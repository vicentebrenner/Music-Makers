import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Caixa de cantos redondos, com a textura no mesmo tamanho em todas as faces
export function caixa(largura: number, altura: number, fundo: number, raio: number, segmentos = 4) {
  const geo = new RoundedBoxGeometry(largura, altura, fundo, segmentos, raio)
  const { position: p, normal: n, uv } = geo.attributes
  for (let i = 0; i < p.count; i++) {
    const u = Math.abs(n.getX(i)) > 0.7 ? p.getZ(i) : p.getX(i)
    const v = Math.abs(n.getY(i)) > 0.7 ? p.getZ(i) : p.getY(i)
    uv.setXY(i, u * 0.22 + 0.5, v * 0.22 + 0.5)
  }
  return geo
}

// Abertura comprida de pontas redondas, para as grades
export function rasgo(x1: number, y1: number, x2: number, y2: number, raio: number) {
  const angulo = Math.atan2(y2 - y1, x2 - x1)
  const caminho = new THREE.Path()
  caminho.absarc(x2, y2, raio, angulo - Math.PI / 2, angulo + Math.PI / 2)
  caminho.absarc(x1, y1, raio, angulo + Math.PI / 2, angulo + Math.PI * 1.5)
  caminho.closePath()
  return caminho
}

export function chapa(largura: number, altura: number, raio: number, rasgos: THREE.Path[] = []) {
  const x = largura / 2 - raio
  const y = altura / 2 - raio
  const volta = Math.PI / 2
  const forma = new THREE.Shape()
  forma.absarc(x, y, raio, 0, volta)
  forma.absarc(-x, y, raio, volta, 2 * volta)
  forma.absarc(-x, -y, raio, 2 * volta, 3 * volta)
  forma.absarc(x, -y, raio, 3 * volta, 4 * volta)
  forma.holes.push(...rasgos)
  return new THREE.ExtrudeGeometry(forma, {
    depth: 0.03,
    bevelEnabled: true,
    bevelSize: 0.018,
    bevelThickness: 0.018,
    bevelSegments: 3,
    curveSegments: 10,
  })
}

// Inclina as normais da frente: a chapa plana reflete a luz como se fosse abaulada
export function abaula(geo: THREE.BufferGeometry, forcaX: number, forcaY: number) {
  const { position: p, normal: n } = geo.attributes
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    if (n.getZ(i) <= 0.5) continue
    v.set(n.getX(i) + p.getX(i) * forcaX, n.getY(i) + p.getY(i) * forcaY, n.getZ(i)).normalize()
    n.setXYZ(i, v.x, v.y, v.z)
  }
  return geo
}

// Põe uma peça no lugar, com sombra. Sem dizer onde, ela entra no instrumento
export const montador = (instrumento: THREE.Group) => (geo: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], x: number, y: number, z: number, pai: THREE.Object3D = instrumento) => {
  const objeto = new THREE.Mesh(geo, material)
  objeto.position.set(x, y, z)
  objeto.castShadow = objeto.receiveShadow = true
  pai.add(objeto)
  return objeto
}
