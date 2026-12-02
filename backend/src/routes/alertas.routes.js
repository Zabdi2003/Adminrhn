import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { pool } from '../config/db.js';
import { getMongoDb } from '../config/mongo.js';
import { alcance, exigirEmpresa, permitir, STAFF, NOMINA } from '../middlewares/auth.js';
import { h, errorHttp } from '../utils.js';

const router = Router();

router.get('/', permitir(...STAFF), h(async (req, res) => {
  const { revisada, id_empresa } = req.query;
  const dbMongo = getMongoDb();
  if (!dbMongo) return res.json([]);

  const filtro = {};
  if (revisada !== undefined && revisada !== '') {
    filtro.revisada = revisada === 'true' ? true : { $ne: true };
  }

  const empresasPermitidas = alcance(req);
  if (id_empresa) {
    filtro.id_empresa = Number(id_empresa);
  } else if (empresasPermitidas) {
    filtro.id_empresa = { $in: empresasPermitidas };
  }

  const docs = await dbMongo.collection('bitacora_auditoria').find(filtro).toArray();
  if (docs.length === 0) return res.json([]);

  const [empresasRes, nominasRes, empleadosRes] = await Promise.all([
    pool.query('SELECT id_empresa, nombre_comercial FROM empresas'),
    pool.query('SELECT id_nomina, periodo_nombre FROM nominas_cabecera'),
    pool.query('SELECT id_empleado, nombres, primer_apellido FROM empleados'),
  ]);

  const mapEmpresas = new Map(empresasRes.rows.map((e) => [e.id_empresa, e.nombre_comercial]));
  const mapNominas = new Map(nominasRes.rows.map((n) => [n.id_nomina, n.periodo_nombre]));
  const mapEmpleados = new Map(empleadosRes.rows.map((e) => [e.id_empleado, e]));

  const ordenSeveridad = { ALTA: 1, MEDIA: 2, BAJA: 3 };

  const rows = docs
    .map((a) => {
      const emp = a.id_empleado ? mapEmpleados.get(Number(a.id_empleado)) : null;
      return {
        ...a,
        id_alerta: a.id_alerta ?? a._id.toString(),
        empresa: mapEmpresas.get(Number(a.id_empresa)) || null,
        periodo_nombre: a.id_nomina ? mapNominas.get(Number(a.id_nomina)) || null : null,
        nombres: emp?.nombres || null,
        primer_apellido: emp?.primer_apellido || null,
        revisada: Boolean(a.revisada),
      };
    })
    .sort((a, b) => {
      if (a.revisada !== b.revisada) return Number(a.revisada) - Number(b.revisada);
      const sevA = ordenSeveridad[a.severidad] || 4;
      const sevB = ordenSeveridad[b.severidad] || 4;
      if (sevA !== sevB) return sevA - sevB;
      return new Date(b.fecha_creacion || 0) - new Date(a.fecha_creacion || 0);
    });

  res.json(rows);
}));

router.patch('/:id', permitir(...NOMINA), h(async (req, res) => {
  const dbMongo = getMongoDb();
  if (!dbMongo) throw errorHttp(503, 'MongoDB no disponible');

  const { id } = req.params;
  const col = dbMongo.collection('bitacora_auditoria');
  const filtro = ObjectId.isValid(id)
    ? { $or: [{ _id: new ObjectId(id) }, { id_alerta: id }, { id_alerta: Number(id) }] }
    : { $or: [{ id_alerta: id }, { id_alerta: Number(id) }] };

  const alerta = await col.findOne(filtro);
  if (!alerta) throw errorHttp(404, 'Alerta no encontrada');

  if (alerta.id_empresa) {
    exigirEmpresa(req, Number(alerta.id_empresa));
  }

  const revisada = Boolean(req.body.revisada);
  await col.updateOne({ _id: alerta._id }, { $set: { revisada } });

  res.json({
    ...alerta,
    id_alerta: alerta.id_alerta ?? alerta._id.toString(),
    revisada,
  });
}));

export default router;