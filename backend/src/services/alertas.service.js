import { ObjectId } from 'mongodb';
import { pool } from '../config/db.js';
import { getMongoDb } from '../config/mongo.js';

const ORDEN = { ALTA: 1, MEDIA: 2, BAJA: 3 };
export const coleccion = () => getMongoDb().collection('bitacora_auditoria');

// La colección también guarda otros registros de la bitácora; solo son alertas
// los documentos con tipo y una severidad válida
export const ES_ALERTA = { tipo: { $type: 'string' }, severidad: { $in: ['ALTA', 'MEDIA', 'BAJA'] } };

// Agrega nombres de empresa, periodo y empleado (viven en PostgreSQL) y ordena por severidad
export async function enriquecer(docs) {
  if (!docs.length) return [];
  const ids = (campo) => [...new Set(docs.map((d) => Number(d[campo])).filter(Number.isInteger))];
  const [empresas, nominas, empleados] = await Promise.all([
    pool.query('SELECT id_empresa, nombre_comercial FROM empresas WHERE id_empresa = ANY($1)', [ids('id_empresa')]),
    pool.query('SELECT id_nomina, periodo_nombre FROM nominas_cabecera WHERE id_nomina = ANY($1)', [ids('id_nomina')]),
    pool.query('SELECT id_empleado, nombres, primer_apellido FROM empleados WHERE id_empleado = ANY($1)', [ids('id_empleado')]),
  ]);
  const mE = new Map(empresas.rows.map((r) => [r.id_empresa, r.nombre_comercial]));
  const mN = new Map(nominas.rows.map((r) => [r.id_nomina, r.periodo_nombre]));
  const mP = new Map(empleados.rows.map((r) => [r.id_empleado, r]));

  return docs
    .map(({ _id, ...a }) => {
      const p = mP.get(Number(a.id_empleado));
      return {
        ...a,
        id_alerta: a.id_alerta ?? _id.toString(),
        empresa: mE.get(Number(a.id_empresa)) ?? null,
        periodo_nombre: mN.get(Number(a.id_nomina)) ?? null,
        nombres: p?.nombres ?? null,
        primer_apellido: p?.primer_apellido ?? null,
        revisada: Boolean(a.revisada),
        origen: a.origen ?? 'REGLA',
      };
    })
    .sort((a, b) => Number(a.revisada) - Number(b.revisada)
      || (ORDEN[a.severidad] ?? 4) - (ORDEN[b.severidad] ?? 4)
      || new Date(b.fecha_creacion ?? 0) - new Date(a.fecha_creacion ?? 0));
}

export async function listar({ revisada, id_empresa, id_nomina }, alcance) {
  const filtro = { ...ES_ALERTA };
  if (revisada === 'true' || revisada === true) filtro.revisada = true;
  else if (revisada === 'false' || revisada === false) filtro.revisada = { $ne: true };
  if (id_nomina) filtro.id_nomina = Number(id_nomina);
  if (id_empresa) filtro.id_empresa = Number(id_empresa);
  if (alcance) filtro.id_empresa = id_empresa && alcance.includes(Number(id_empresa)) ? Number(id_empresa) : { $in: alcance };
  return enriquecer(await coleccion().find(filtro).limit(500).toArray());
}

// Conteo de pendientes agrupado por un campo (id_empresa o id_nomina)
export async function pendientesPor(campo, ids, { severidad } = {}) {
  const filtro = { ...ES_ALERTA, revisada: { $ne: true }, [campo]: { $in: ids.map(Number) } };
  if (severidad) filtro.severidad = severidad;
  const grupos = await coleccion().aggregate([
    { $match: filtro },
    { $group: { _id: `$${campo}`, n: { $sum: 1 } } },
  ]).toArray();
  return new Map(grupos.map((g) => [Number(g._id), g.n]));
}

export async function buscar(id) {
  const filtro = ObjectId.isValid(id) && String(id).length === 24
    ? { ...ES_ALERTA, _id: new ObjectId(id) }
    : { ...ES_ALERTA, id_alerta: Number.isNaN(Number(id)) ? id : Number(id) };
  return coleccion().findOne(filtro);
}

export async function marcar(doc, revisada, idUsuario) {
  await coleccion().updateOne({ _id: doc._id }, {
    $set: { revisada, revisada_por: revisada ? idUsuario : null, revisada_en: revisada ? new Date() : null },
  });
  const [r] = await enriquecer([{ ...doc, revisada }]);
  return r;
}
