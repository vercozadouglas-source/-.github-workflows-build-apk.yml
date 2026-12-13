// Hook de resolução do Node: 'three' aponta para a cópia empacotada em vendor/ (o jogo usa um importmap no navegador).
export async function resolve(specifier, context, next) {
  if (specifier === 'three') return { url: new URL('../../vendor/three/three.module.min.js', import.meta.url).href, shortCircuit: true };
  return next(specifier, context);
}
