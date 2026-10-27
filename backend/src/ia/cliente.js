import Anthropic from '@anthropic-ai/sdk';

// Si no hay ANTHROPIC_API_KEY en .env, el sistema funciona solo con reglas (sin IA)
export const iaDisponible = () => Boolean(process.env.ANTHROPIC_API_KEY);
const modelo = () => process.env.IA_MODEL || 'claude-haiku-5-5';

let cliente;
const getCliente = () => (cliente ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY }));

// Pide una respuesta y la interpreta como JSON
export async function pedirJSON({ system, content, maxTokens = 1500 }) {
  const resp = await getCliente().messages.create({
    model: modelo(),
    max_tokens: maxTokens,
    system,
    messages: [{ role: 'user', content }],
  });
  const texto = resp.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  const limpio = texto.replace(/```(?:json)?/g, '').trim();
  const inicio = limpio.search(/[[{]/);
  return JSON.parse(limpio.slice(inicio));
}
