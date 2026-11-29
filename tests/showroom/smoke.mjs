// Teste de fumaça do Showroom 3D (public/showroom-3d.html).
// Uso: npx playwright install chromium && node tests/showroom/smoke.mjs
// Verifica, em todas as tipologias: erros de JavaScript, peças fora do vão em 7 pontos da abertura,
// peças móveis que deixaram de se mover e os principais fluxos da interface.
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const file = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public/showroom-3d.html');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND/.test(m.text())) errors.push(m.text()); });
await page.goto(`file://${file}?debug=1`);
await page.click('[data-q="leve"]');
await page.waitForTimeout(1500);

const problems = await page.evaluate(() => {
  const R = window.__showroom, T = window.THREE, out = [];
  const types = ['correr2', 'correr3', 'correr4', 'veneziana', 'persiana', 'camarao', 'giro', 'osci', 'maxim', 'basculante', 'pivot', 'fixo'];
  for (const type of types) for (const [W, H] of [[1, 1], [2.4, 2.5], [6, 3.2]]) {
    Object.assign(R.S, { type, W, H, line: 'suprema', bandeira: H >= 2.5, contramarco: W === 2.4 });
    R.rebuildNow();
    const y0 = R.S.H >= 1.9 || type === 'pivot' ? 0 : Math.max(0.3, 2.2 - R.S.H);
    const outside = m => { for (let a = m; a; a = a.parent) if (a.userData.outside) return true; return false; };
    const movingIn = m => { for (let a = m.parent; a; a = a.parent) if (a.userData.anim && !a.userData.outside) return true; return false; };
    const snap = () => { const list = []; R.rig.group.traverse(m => { if (m.isMesh && m.visible && !m.isInstancedMesh && movingIn(m)) { m.geometry.computeBoundingBox(); list.push(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); } }); return list; };
    let first = null, last = null;
    for (const t of [0, 0.04, 0.1, 0.2, 0.5, 0.8, 1]) {
      R.rig.update(t); R.rig.group.updateMatrixWorld(true);
      const box = new T.Box3();
      R.rig.group.traverse(m => { if (m.isMesh && m.visible && !m.isInstancedMesh && !outside(m)) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); } });
      if (box.min.x < -W / 2 - 0.012 || box.max.x > W / 2 + 0.012) out.push(`${type} ${W}x${H} t=${t}: peça fora do vão na largura`);
      if (box.max.y > y0 + H + 0.012 || box.min.y < y0 - 0.012) out.push(`${type} ${W}x${H} t=${t}: peça fora do vão na altura`);
      if (t === 0) first = snap(); if (t === 1) last = snap();
    }
    R.rig.update(0);
    // peças móveis: soma de quanto cada caixa mudou (posição e tamanho) entre fechado e aberto
    let moved = 0;
    first.forEach((b0, i) => { const b1 = last[i]; if (b1) moved += b0.min.distanceTo(b1.min) + b0.max.distanceTo(b1.max); });
    if (type !== 'fixo' && moved < 1e-3) out.push(`${type} ${W}x${H}: nada se moveu entre fechado e aberto`);
  }
  return out;
});

for (const v of ['front', 'detail', 'corte', 'persp']) { await page.click(`[data-view="${v}"]`); await page.waitForTimeout(200); }
await page.click('#panel [data-action="capture"]');
await page.waitForTimeout(1500);
if (await page.$eval('#shot', e => e.hidden)) problems.push('captura da proposta não abriu');

console.log(problems.length ? problems.join('\n') : 'geometria e interface ok');
console.log(errors.length ? errors.join('\n') : 'sem erros de JavaScript');
await browser.close();
process.exit(problems.length || errors.length ? 1 : 0);
