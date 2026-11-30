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
  const types = ['correr2', 'correr3', 'correr4', 'veneziana', 'persiana', 'camarao', 'giro', 'osci', 'maxim', 'basculante', 'pivot', 'fixo', 'box',
    'giro:lambri', 'giro:ripado', 'giro:veneziana', 'pivot:misto', 'guardacorpo:u', 'guardacorpo:colunas', 'guardacorpo:tubular', 'corrimao:parede', 'corrimao:duplo', 'corrimao:lateral',
    'guilhotina', 'portao:correr', 'portao:basculante', 'brise'];
  for (const spec of types) for (const [W0, H0] of [[0.4, 0.4], [1, 1], [2.4, 2.5], [6, 3.2]]) {
    const [type, v] = spec.split(':');
    Object.assign(R.S, { type, W: W0, H: H0, line: 'suprema', bandeira: H0 >= 2.5, contramarco: W0 === 2.4, infill: 'vidro', grid: W0 === 2.4 ? 'quadriculado' : 'none' });
    if (v) Object.assign(R.S, type === 'guardacorpo' ? { rail: v } : type === 'corrimao' ? { corr: v } : type === 'portao' ? { portao: v, pfill: ['lambri', 'ripado', 'gradil'][Math.round(W0) % 3] } : { infill: v });
    R.rebuildNow();
    const W = R.S.W, H = R.S.H, B = R.bounds, y0 = B.y0;
    const outside = m => { for (let a = m; a; a = a.parent) if (a.userData.outside) return true; return false; };
    const movingIn = m => { for (let a = m.parent; a; a = a.parent) if (a.userData.anim && !a.userData.outside) return true; return false; };
    const snap = () => { const list = []; R.rig.group.traverse(m => { if (m.isMesh && m.visible && !m.isInstancedMesh && movingIn(m)) { m.geometry.computeBoundingBox(); list.push(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); } }); return list; };
    let first = null, last = null;
    for (const t of [0, 0.04, 0.1, 0.2, 0.5, 0.8, 1]) {
      R.rig.update(t); R.rig.group.updateMatrixWorld(true);
      const box = new T.Box3();
      R.rig.group.traverse(m => { if (m.isMesh && m.visible && !m.isInstancedMesh && !outside(m)) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); } });
      if (box.min.x < B.x0 - (R.rig.reachL || 0) - 0.012 || box.max.x > B.x1 + 0.012) out.push(`${spec} ${W}x${H} t=${t}: peça fora do vão na largura`);
      if (box.max.y > B.y1 + 0.012 || box.min.y < y0 - 0.012) out.push(`${spec} ${W}x${H} t=${t}: peça fora do vão na altura`);
      if (t === 0) first = snap(); if (t === 1) last = snap();
    }
    R.rig.update(0);
    { const h = location.hash, before = JSON.stringify(R.S); if (h && R.hashOK && !R.hashOK(h)) out.push(`${spec}: link não reproduz a configuração`); }
    // peças móveis: soma de quanto cada caixa mudou (posição e tamanho) entre fechado e aberto
    let moved = 0;
    first.forEach((b0, i) => { const b1 = last[i]; if (b1) moved += b0.min.distanceTo(b1.min) + b0.max.distanceTo(b1.max); });
    // peça que se move dentro do seu corpo rígido não pode ter sido fundida como estática (ficaria congelada)
    { const hid = []; R.rig.group.traverse(m => { if (m.isMesh && !m.visible) hid.push(m); });
      const body = m => { for (let a = m.parent; a; a = a.parent) if (a.userData.anim || a === R.rig.group) return a; return R.rig.group; };
      const rel = t => { R.rig.update(t); R.rig.group.updateMatrixWorld(true); return hid.map(m => new T.Matrix4().copy(body(m).matrixWorld).invert().multiply(m.matrixWorld)); };
      const a0 = rel(0), a1 = rel(1); R.rig.update(0);
      if (a0.some((m, i) => m.elements.some((v, j) => Math.abs(v - a1[i].elements[j]) > 1e-5))) out.push(`${spec} ${W}x${H}: peça móvel congelada pela fusão estática`); }
    if (!R.rig.fixed && moved < 1e-3) out.push(`${spec} ${W}x${H}: nada se moveu entre fechado e aberto`);
  }
  return out;
});

await page.evaluate(() => { const R = window.__showroom; Object.assign(R.S, { type: 'correr2', W: 2, H: 1.4 }); R.rebuildNow(); });
for (const v of ['front', 'detail', 'corte', 'persp']) { await page.click(`[data-view="${v}"]`); await page.waitForTimeout(200); }
await page.click('#panel [data-action="capture"]');
await page.waitForTimeout(1500);
if (await page.$eval('#shot', e => e.hidden)) problems.push('captura da proposta não abriu');

console.log(problems.length ? problems.join('\n') : 'geometria e interface ok');
console.log(errors.length ? errors.join('\n') : 'sem erros de JavaScript');
await browser.close();
process.exit(problems.length || errors.length ? 1 : 0);
