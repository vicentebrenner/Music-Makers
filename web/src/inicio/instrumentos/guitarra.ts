import * as THREE from 'three'
import { encordoa } from './cordas'
import { abaula, caixa, chapa, montador } from './formas'
import type { Instrumento } from './palco'
import { tocaGuitarra } from './som'
import { letreiro, perolado } from './texturas'

const CORES = {
  claro: { corpo: '#d3121f', escudo: '#f6f3ee' },
  escuro: { corpo: '#5a24ea', escudo: '#1b1a20' },
}
const CAVALETE = -1.86
const PESTANA = 2.3
const FRENTE = 0.3

function contorno() {
  const forma = new THREE.Shape()
  forma.moveTo(-0.14, 0.26)
  forma.bezierCurveTo(-0.12, 0.52, 0.16, 0.66, 0.46, 0.76)
  forma.bezierCurveTo(0.68, 0.84, 0.62, 1.07, 0.34, 1.09)
  forma.bezierCurveTo(-0.2, 1.12, -0.62, 0.84, -1.04, 0.84)
  forma.bezierCurveTo(-1.5, 0.84, -1.66, 1.25, -2.2, 1.25)
  forma.bezierCurveTo(-2.86, 1.25, -3.14, 0.7, -3.14, 0.04)
  forma.bezierCurveTo(-3.14, -0.74, -2.76, -1.3, -2.06, -1.3)
  forma.bezierCurveTo(-1.54, -1.3, -1.42, -0.88, -1.02, -0.88)
  forma.bezierCurveTo(-0.66, -0.88, -0.42, -1.1, -0.06, -1.09)
  forma.bezierCurveTo(0.24, -1.07, 0.3, -0.84, 0.08, -0.72)
  forma.bezierCurveTo(-0.22, -0.56, -0.4, -0.5, -0.42, -0.26)
  forma.lineTo(-0.42, 0.26)
  return forma
}

function escudoDaFrente() {
  const forma = new THREE.Shape()
  forma.moveTo(-0.2, 0.3)
  forma.bezierCurveTo(-0.16, 0.56, 0.1, 0.72, 0.3, 0.84)
  forma.bezierCurveTo(-0.1, 0.9, -0.6, 0.66, -1, 0.62)
  forma.bezierCurveTo(-1.3, 0.6, -1.5, 0.56, -1.56, 0.36)
  forma.lineTo(-1.56, -0.4)
  forma.bezierCurveTo(-1.8, -0.5, -2.16, -0.52, -2.44, -0.66)
  forma.bezierCurveTo(-2.62, -0.78, -2.5, -1.04, -2.2, -1.08)
  forma.bezierCurveTo(-1.64, -1.12, -1.42, -0.68, -1, -0.68)
  forma.bezierCurveTo(-0.66, -0.68, -0.4, -0.86, -0.06, -0.88)
  forma.bezierCurveTo(-0.34, -0.7, -0.5, -0.5, -0.5, -0.3)
  forma.lineTo(-0.5, 0.3)
  return forma
}

export function criaGuitarra(redesenha: () => void): Instrumento {
  const laca = { roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.03 }
  const corpo = new THREE.MeshPhysicalMaterial({ ...laca, metalness: 0.25 })
  const escudo = new THREE.MeshPhysicalMaterial({ ...laca, map: perolado() })
  const madeiraClara = new THREE.MeshPhysicalMaterial({ ...laca, color: '#e0a65e' })
  const jacaranda = new THREE.MeshPhysicalMaterial({ color: '#2a1610', roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.25 })
  const cromo = new THREE.MeshStandardMaterial({ color: '#f1f1f4', metalness: 1, roughness: 0.12 })
  // De frente, o cromo puro só reflete a sala escura: o níquel dos captadores e da ponte é mais claro
  const niquel = new THREE.MeshPhysicalMaterial({ ...laca, color: '#dcdde2', metalness: 0.55, roughness: 0.24 })
  const corda = new THREE.MeshStandardMaterial({ color: '#f4f4f6', metalness: 0.85, roughness: 0.2 })
  const preto = new THREE.MeshPhysicalMaterial({ ...laca, color: '#101012' })
  const madreperola = new THREE.MeshPhysicalMaterial({ ...laca, color: '#f6f1ea', iridescence: 0.7, iridescenceIOR: 1.4 })
  const letra = new THREE.MeshStandardMaterial({ map: letreiro(redesenha), transparent: true, roughness: 0.4 })

  const guitarra = new THREE.Group()
  const poe = montador(guitarra)
  // A borda bem arredondada é o que faz a laca brilhar
  const madeira = poe(new THREE.ExtrudeGeometry(contorno(), { depth: 0.26, bevelEnabled: true, bevelSize: 0.1, bevelOffset: -0.1, bevelThickness: 0.13, bevelSegments: 10, curveSegments: 40 }), corpo, 0, 0, -FRENTE + 0.17)
  const frente = poe(new THREE.ExtrudeGeometry(escudoDaFrente(), { depth: 0.012, bevelEnabled: true, bevelSize: 0.014, bevelOffset: -0.014, bevelThickness: 0.014, bevelSegments: 3, curveSegments: 32 }), escudo, 0, 0, FRENTE - 0.012)

  // Dois captadores cromados com os polos aparentes
  for (const x of [-0.74, -1.36]) {
    poe(chapa(0.36, 0.84, 0.05), preto, x, 0, FRENTE + 0.012)
    poe(abaula(caixa(0.27, 0.7, 0.1, 0.045, 5), 1.6, 0.5), niquel, x, 0, FRENTE + 0.055)
    for (let i = 0; i < 6; i++) poe(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 14).rotateX(Math.PI / 2), preto, x, 0.21 - i * 0.084, FRENTE + 0.107)
  }

  // Ponte com um carrinho por corda
  poe(chapa(0.32, 0.72, 0.05), niquel, CAVALETE - 0.06, 0, FRENTE + 0.004)
  for (let i = 0; i < 6; i++) poe(caixa(0.2, 0.068, 0.075, 0.018, 3), niquel, CAVALETE - 0.03, 0.2 - i * 0.08, FRENTE + 0.075)

  // Botões, chave e entrada do cabo
  for (const [x, y] of [[-1.86, -0.72], [-2.14, -0.82], [-2.4, -0.88]]) {
    poe(new THREE.CylinderGeometry(0.105, 0.125, 0.05, 32).rotateX(Math.PI / 2), cromo, x, y, FRENTE + 0.035)
    poe(new THREE.CylinderGeometry(0.085, 0.1, 0.12, 24).rotateX(Math.PI / 2), preto, x, y, FRENTE + 0.1)
    poe(new THREE.BoxGeometry(0.014, 0.07, 0.006), madreperola, x, y + 0.045, FRENTE + 0.163)
  }
  poe(new THREE.CapsuleGeometry(0.026, 0.13, 6, 12).rotateX(1.1), madreperola, -1.5, -0.6, FRENTE + 0.09)
  poe(new THREE.TorusGeometry(0.05, 0.02, 10, 24), cromo, -2.72, -0.66, FRENTE - 0.01)

  // Braço e mão, com as seis tarraxas do mesmo lado
  poe(new THREE.CapsuleGeometry(0.19, 2.6, 8, 20).rotateZ(Math.PI / 2).scale(1, 1.06, 0.62), madeiraClara, 0.93, 0, FRENTE - 0.075)
  const mao = new THREE.Shape()
  mao.moveTo(0, 0.2)
  mao.bezierCurveTo(0.16, 0.22, 0.18, 0.42, 0.36, 0.44)
  mao.lineTo(1.02, 0.36)
  mao.bezierCurveTo(1.24, 0.32, 1.24, 0.02, 1.04, -0.04)
  mao.bezierCurveTo(0.8, -0.1, 0.5, -0.12, 0.34, -0.24)
  mao.bezierCurveTo(0.24, -0.3, 0.12, -0.21, 0, -0.2)
  const grupo = new THREE.Group()
  grupo.position.set(PESTANA + 0.02, 0, FRENTE - 0.08)
  grupo.rotation.y = 0.12
  guitarra.add(grupo)
  poe(new THREE.ExtrudeGeometry(mao, { depth: 0.07, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.025, bevelSegments: 4, curveSegments: 24 }), madeiraClara, 0, 0, 0, grupo)
  for (let i = 0; i < 6; i++) {
    const x = 0.3 + i * 0.145
    const y = 0.27 - i * 0.022
    poe(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 20).rotateX(Math.PI / 2), cromo, x, y, 0.105, grupo)
    poe(new THREE.CylinderGeometry(0.024, 0.024, 0.13, 14).rotateX(Math.PI / 2), cromo, x, y, 0.15, grupo)
    poe(new THREE.CylinderGeometry(0.014, 0.014, 0.2, 8), cromo, x, y + 0.2, 0.03, grupo)
    poe(new THREE.CapsuleGeometry(0.042, 0.05, 6, 12).rotateZ(Math.PI / 2).scale(1, 1, 0.6), cromo, x, y + 0.32, 0.03, grupo)
  }
  poe(new THREE.PlaneGeometry(0.72, 0.1125), letra, 0.76, 0.04, 0.1, grupo).castShadow = false

  const cordas = encordoa({
    poe, redesenha, cavalete: CAVALETE, pestana: PESTANA, frente: FRENTE, largura: 0.48, casas: 21, corpo: [frente, madeira],
    // Mi maior
    notas: [40, 47, 52, 56, 59, 64],
    toca: tocaGuitarra,
    materiais: { escala: jacaranda, metal: cromo, corda, marca: madreperola, pestana: madreperola },
  })
  guitarra.rotation.z = 0.24
  guitarra.position.set(-0.05, 0.05, 0)

  return {
    ...cordas,
    objeto: guitarra,
    pinta(tema) {
      const cores = CORES[tema]
      corpo.color.set(cores.corpo)
      escudo.color.set(cores.escudo)
      letra.color.set('#2a1610')
      preto.color.set(tema === 'claro' ? '#101012' : '#e9e6f2')
    },
  }
}
