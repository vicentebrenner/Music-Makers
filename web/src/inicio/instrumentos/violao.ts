import * as THREE from 'three'
import { encordoa } from './cordas'
import { abaula, chapa, montador } from './formas'
import type { Instrumento } from './palco'
import { tocaCorda } from './som'
import { madeira } from './texturas'

const CORES = {
  claro: { tampo: '#f3c684', lado: '#8e3f1d', roseta: '#c81f2a' },
  escuro: { tampo: '#d8964f', lado: '#5a2413', roseta: '#7c4dff' },
}
const BOCA = -0.82
const CAVALETE = -1.8
const PESTANA = 2.35
const FRENTE = 0.42

// Metade de cima do contorno, da base até o braço; a outra metade é o espelho
const CURVAS = [
  [-3.12, 0.8, -2.82, 1.34, -2.12, 1.34],
  [-1.62, 1.34, -1.46, 0.86, -1.02, 0.86],
  [-0.66, 0.86, -0.62, 1.01, -0.32, 1.01],
  [0.04, 1.01, 0.12, 0.6, 0.12, 0.2],
]
function contorno(folga = 0) {
  const forma = new THREE.Shape()
  const pontos = new THREE.Path()
  pontos.moveTo(-3.12, 0)
  for (const [a, b, c, d, e, f] of CURVAS) pontos.bezierCurveTo(a, b, c, d, e, f)
  const metade = pontos.getPoints(24)
  const volta = [...metade, ...metade.slice(1).reverse().map(({ x, y }) => new THREE.Vector2(x, -y))]
  // Afasta cada ponto do meio do corpo, para o filete e o tampo ficarem paralelos à borda
  volta.forEach((ponto, i) => {
    const antes = volta[(i + volta.length - 1) % volta.length]
    const depois = volta[(i + 1) % volta.length]
    const rumo = depois.clone().sub(antes).normalize()
    const x = ponto.x - rumo.y * folga
    const y = ponto.y + rumo.x * folga
    if (i) forma.lineTo(x, y)
    else forma.moveTo(x, y)
  })
  return forma
}

export function criaViolao(redesenha: () => void): Instrumento {
  const veios = madeira()
  const verniz = { roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.04 }
  const tampo = new THREE.MeshPhysicalMaterial({ ...verniz, map: veios })
  const lado = new THREE.MeshPhysicalMaterial({ ...verniz, map: veios })
  const roseta = new THREE.MeshPhysicalMaterial({ ...verniz })
  const marfim = new THREE.MeshPhysicalMaterial({ ...verniz, color: '#f7efdf' })
  const ebano = new THREE.MeshPhysicalMaterial({ color: '#1d1411', roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3 })
  const fundo = new THREE.MeshStandardMaterial({ color: '#150c08', roughness: 1 })
  const escudo = new THREE.MeshPhysicalMaterial({ ...verniz, color: '#2b110a' })
  const metal = new THREE.MeshStandardMaterial({ color: '#efeff2', metalness: 1, roughness: 0.16 })
  const corda = new THREE.MeshStandardMaterial({ color: '#f0d9a8', metalness: 0.9, roughness: 0.25 })

  const violao = new THREE.Group()
  const poe = montador(violao)
  const borda = { bevelEnabled: true, bevelSegments: 4, curveSegments: 1 }
  const lateral = poe(new THREE.ExtrudeGeometry(contorno(-0.03), { ...borda, depth: 0.74, bevelSize: 0.03, bevelThickness: 0.03 }), lado, 0, 0, -0.37)
  // Filete claro na frente e atrás, e o tampo abaulado por dentro dele
  for (const z of [0.35, -0.4]) poe(new THREE.ExtrudeGeometry(contorno(0.004), { ...borda, depth: 0.03, bevelSize: 0.012, bevelThickness: 0.012 }), marfim, 0, 0, z)
  const forma = contorno(-0.045)
  forma.holes.push(new THREE.Path().absarc(BOCA, 0, 0.33, 0, Math.PI * 2, true))
  const placa = new THREE.ExtrudeGeometry(forma, { ...borda, depth: 0.012, bevelSize: 0.01, bevelThickness: 0.012, curveSegments: 40 })
  const frente = poe(abaula(placa.translate(1.5, 0, 0), 0.05, 0.16).translate(-1.5, 0, 0), tampo, 0, 0, FRENTE - 0.02)

  // Boca com fundo escuro e roseta em anéis
  const plano = (geo: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) => {
    poe(geo, material, x, y, z).castShadow = false
  }
  plano(new THREE.CircleGeometry(0.34, 48), fundo, BOCA, 0, FRENTE - 0.012)
  const aneis: [number, number, THREE.Material][] = [[0.335, 0.35, marfim], [0.36, 0.385, ebano], [0.385, 0.45, roseta], [0.45, 0.475, ebano], [0.485, 0.497, marfim]]
  for (const [dentro, fora, material] of aneis) plano(new THREE.RingGeometry(dentro, fora, 72), material, BOCA, 0, FRENTE + 0.007)

  // Escudo em gota, abaixo da boca
  const gota = new THREE.Shape()
  gota.moveTo(-0.62, -0.46)
  gota.bezierCurveTo(-0.5, -0.62, -0.56, -0.86, -0.86, -0.93)
  gota.bezierCurveTo(-1.2, -1, -1.5, -0.88, -1.46, -0.6)
  gota.bezierCurveTo(-1.44, -0.42, -1.34, -0.28, -1.3, -0.16)
  gota.absarc(BOCA, 0, 0.51, Math.PI + 0.32, Math.PI * 1.5 + 0.41, false)
  plano(new THREE.ExtrudeGeometry(gota, { depth: 0.006, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.006, bevelSegments: 2 }), escudo, 0, 0, FRENTE + 0.004)

  // Cavalete com rastilho e pinos
  poe(chapa(0.26, 1.06, 0.09), ebano, CAVALETE - 0.05, 0, FRENTE + 0.012)
  poe(new THREE.CapsuleGeometry(0.018, 0.5, 4, 8), marfim, CAVALETE, 0, FRENTE + 0.08)
  for (let i = 0; i < 6; i++) poe(new THREE.SphereGeometry(0.026, 14, 10), marfim, CAVALETE - 0.1, 0.19 - i * 0.076, FRENTE + 0.065)

  // Braço, tróculo e mão
  poe(new THREE.CapsuleGeometry(0.19, 2.2, 8, 20).rotateZ(Math.PI / 2).scale(1, 1.12, 0.72), lado, 1.16, 0, FRENTE - 0.09)
  const mao = new THREE.Group()
  mao.position.set(PESTANA + 0.5, 0, FRENTE - 0.02)
  mao.rotation.y = 0.18
  violao.add(mao)
  poe(chapa(0.98, 0.6, 0.09), lado, 0, 0, -0.05, mao)
  poe(chapa(0.95, 0.57, 0.08), ebano, 0, 0, -0.018, mao)
  for (const x of [-0.27, 0.02, 0.31]) {
    for (const y of [1, -1]) {
      poe(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 20).rotateX(Math.PI / 2), metal, x, y * 0.17, 0.045, mao)
      poe(new THREE.CylinderGeometry(0.026, 0.026, 0.16, 14).rotateX(Math.PI / 2), metal, x, y * 0.17, 0.09, mao)
      poe(new THREE.CylinderGeometry(0.016, 0.016, 0.2, 10), metal, x, y * 0.37, -0.03, mao)
      poe(new THREE.CapsuleGeometry(0.055, 0.075, 6, 14).rotateZ(Math.PI / 2).scale(1, 1, 0.6), marfim, x, y * 0.5, -0.03, mao)
    }
  }

  const cordas = encordoa({
    poe, redesenha, cavalete: CAVALETE, pestana: PESTANA, frente: FRENTE, largura: 0.46, casas: 19, corpo: [frente, lateral],
    // Sol maior
    notas: [43, 47, 50, 55, 59, 67],
    toca: tocaCorda,
    materiais: { escala: ebano, metal, corda, marca: marfim, pestana: marfim },
  })
  violao.rotation.z = 0.24
  violao.position.set(0, 0.05, 0)

  return {
    ...cordas,
    objeto: violao,
    pinta(tema) {
      const cores = CORES[tema]
      tampo.color.set(cores.tampo)
      lado.color.set(cores.lado)
      roseta.color.set(cores.roseta)
    },
  }
}
