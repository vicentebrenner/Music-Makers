import * as THREE from 'three'
import type { Tema } from '../../preferencias/contexto'
import { criaFole } from './fole'
import { abaula, caixa, chapa, montador, rasgo } from './formas'
import type { Instrumento } from './palco'
import { tocaNota } from './som'
import { letreiro, perolado } from './texturas'

const CORES = {
  claro: { corpo: '#f4f2ee', metal: '#e4e4ea', pano: '#1a1b20', branca: '#f3f0ea', preta: '#121215', couro: '#1b1a1a', botao: '#ffffff', letra: '#17181c', fole: '#1b1c21', aresta: '#d8232e' },
  escuro: { corpo: '#17171a', metal: '#e6e4e2', pano: '#4a1fc0', branca: '#efeae0', preta: '#0c0c0e', couro: '#161414', botao: '#f3ece2', letra: '#4a1fc0', fole: '#4a1fc0', aresta: '#141416' },
}
const PECAS = ['corpo', 'metal', 'pano', 'branca', 'preta', 'couro', 'botao', 'letra'] as const

const ALTURA = 4.3
const TECLAS_BRANCAS = 24
const NOTA_MAIS_GRAVE = 53
const SEMITONS = [0, 2, 4, 6, 7, 9, 11]

type Tecla = { objeto: THREE.Mesh; nota: number; z: number; pressao: number; alvo: number }

export function criaGaita(redesenha: () => void): Instrumento {
  const materiais = {
    corpo: new THREE.MeshPhysicalMaterial({ map: perolado(), roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 0.22, iridescenceIOR: 1.35 }),
    metal: new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.2, side: THREE.DoubleSide }),
    pano: new THREE.MeshStandardMaterial({ roughness: 1 }),
    branca: new THREE.MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.12 }),
    preta: new THREE.MeshPhysicalMaterial({ roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.1 }),
    couro: new THREE.MeshStandardMaterial({ roughness: 0.6 }),
    botao: new THREE.MeshPhysicalMaterial({ roughness: 0.2, clearcoat: 1 }),
    letra: new THREE.MeshStandardMaterial({ map: letreiro(redesenha), transparent: true, roughness: 0.35, metalness: 0.3 }),
    fole: new THREE.MeshStandardMaterial({ roughness: 0.62, vertexColors: true, side: THREE.DoubleSide }),
  }

  const gaita = new THREE.Group()
  const baixos = new THREE.Group()
  gaita.add(baixos)
  const poe = montador(gaita)

  // Lado das teclas: corpo, grade, registros e tampas
  poe(caixa(1.42, ALTURA, 1.9, 0.2, 6), materiais.corpo, -0.75, 0, 0)
  poe(new THREE.PlaneGeometry(0.94, 3.74), materiais.pano, -0.56, 0, 0.957)
  const gradeTeclas = Array.from({ length: 17 }, (_, i) => {
    const y = -1.66 + i * 0.2
    return rasgo(0.37 - 0.52 * Math.cos(y * 0.75), y - 0.05, 0.38, y + 0.06, 0.052)
  })
  poe(abaula(chapa(1, 3.86, 0.16, gradeTeclas), 0.75, 0.16), materiais.metal, -0.56, 0, 0.965)
  for (let i = 0; i < 9; i++) poe(caixa(0.15, 0.2, 0.1, 0.03, 2), i % 4 ? materiais.branca : materiais.preta, -1.2, 1.2 - i * 0.3, 0.97)
  for (const y of [1.98, -1.98]) poe(chapa(1.4, 1.88, 0.19), materiais.metal, -0.75, y - 0.015, 0).rotation.x = -Math.PI / 2
  const marca = poe(new THREE.PlaneGeometry(1.95, 0.305), materiais.letra, -0.89, 0, 1.02)
  marca.rotation.z = Math.PI / 2
  marca.castShadow = false

  // Teclado
  poe(caixa(1.2, ALTURA - 0.04, 0.5, 0.1), materiais.corpo, -1.98, 0, -0.02)
  const passo = 4.08 / TECLAS_BRANCAS
  const formaBranca = caixa(1.02, passo - 0.012, 0.15, 0.028, 3)
  const formaPreta = caixa(0.62, 0.092, 0.16, 0.03, 3)
  const teclas: Tecla[] = []
  const poeTecla = (geo: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, nota: number) =>
    teclas.push({ objeto: poe(geo, material, x, y, z), nota, z, pressao: 0, alvo: 0 })
  for (let i = 0; i < TECLAS_BRANCAS; i++) {
    const y = 2.04 - passo * (i + 0.5)
    const nota = NOTA_MAIS_GRAVE + SEMITONS[i % 7] + 12 * Math.floor(i / 7)
    poeTecla(formaBranca, materiais.branca, -2, y, 0.29, nota)
    if (i < TECLAS_BRANCAS - 1 && ![3, 6].includes(i % 7)) poeTecla(formaPreta, materiais.preta, -1.78, y - passo / 2, 0.41, nota + 1)
  }

  // Fole e as molduras das duas pontas
  const fole = criaFole(materiais.fole, materiais.metal)
  gaita.add(fole.tecido.objeto, fole.cantos.objeto)
  const moldura = caixa(0.1, 4.2, 1.84, 0.04, 2)
  poe(moldura, materiais.preta, -0.02, 0, 0)
  poe(moldura, materiais.preta, 0.03, 0, 0, baixos)

  // Lado dos baixos: corpo, tampas, grade, 120 botões e alça
  poe(caixa(1.05, ALTURA, 1.9, 0.2, 6), materiais.corpo, 0.57, 0, 0, baixos)
  for (const y of [1.98, -1.98]) poe(chapa(1.03, 1.88, 0.19), materiais.metal, 0.57, y - 0.015, 0, baixos).rotation.x = -Math.PI / 2
  const gradeBaixos = Array.from({ length: 9 }, (_, i) => {
    const y = -0.8 + i * 0.2
    const metade = 0.24 * Math.cos(y * 1.35) + 0.02
    return rasgo(-metade, y - 0.03, metade, y + 0.03, 0.045)
  })
  poe(new THREE.PlaneGeometry(0.66, 2.1), materiais.pano, 0.56, 0, 0.957, baixos)
  poe(abaula(chapa(0.74, 2.24, 0.2, gradeBaixos), 0.8, 0.25), materiais.metal, 0.56, 0, 0.965, baixos)
  const botoes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.036, 0.036, 0.1, 12).rotateZ(Math.PI / 2), materiais.botao, 120)
  const lugar = new THREE.Matrix4()
  for (let i = 0; i < 120; i++) {
    const coluna = i % 6
    botoes.setMatrixAt(i, lugar.makeTranslation(1.12, 1.5 - Math.floor(i / 6) * 0.158 - coluna * 0.025, -0.62 + coluna * 0.13))
  }
  baixos.add(botoes)
  const alca = new THREE.Shape()
  alca.moveTo(1, 1.86)
  alca.quadraticCurveTo(1.6, 0, 1, -1.86)
  alca.lineTo(1, -1.8)
  alca.quadraticCurveTo(1.52, 0, 1, 1.8)
  const couro = new THREE.ExtrudeGeometry(alca, { depth: 0.5, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 24 })
  poe(couro, materiais.couro, 0.02, 0, 0.2, baixos)

  const abre = (comprimento: number, angulo: number) => {
    fole.tecido.abre(comprimento, angulo)
    fole.cantos.abre(comprimento, angulo)
    const raio = comprimento / angulo
    baixos.position.set(raio * Math.sin(angulo), raio * (Math.cos(angulo) - 1), 0)
    baixos.rotation.z = -angulo
    gaita.position.x = -0.35 - (comprimento - 1.7) / 2
  }
  abre(1.75, 0.16)

  const aperta = (tecla: Tecla) => {
    tecla.alvo = 1
    setTimeout(() => {
      tecla.alvo = 0
      redesenha()
    }, 260)
  }

  let sozinha = true
  let tremor = 0
  let proximoAcorde = 0

  return {
    objeto: gaita,
    alvos: teclas.map(({ objeto }) => objeto),
    move(tempo) {
      const onda = Math.sin(tempo / 1300)
      tremor *= 0.97
      abre(1.72 + onda * 0.42 + tremor * 0.12 * Math.sin(tempo / 160), 0.17 + onda * 0.1)
      if (!sozinha || tempo < proximoAcorde) return
      proximoAcorde = tempo + 700 + Math.random() * 700
      const tonica = NOTA_MAIS_GRAVE + 2 + Math.floor(Math.random() * 28)
      teclas.filter(({ nota }) => [0, 4, 7].includes(nota - tonica)).forEach(aperta)
    },
    ajusta(semMovimento) {
      for (const tecla of teclas) {
        if (tecla.pressao === tecla.alvo) continue
        const falta = tecla.alvo - tecla.pressao
        tecla.pressao = semMovimento || Math.abs(falta) < 0.01 ? tecla.alvo : tecla.pressao + falta * 0.35
        tecla.objeto.position.z = tecla.z - tecla.pressao * 0.06
        tecla.objeto.rotation.y = -tecla.pressao * 0.05
      }
    },
    toca(alvo) {
      const tecla = teclas.find(({ objeto }) => objeto === alvo)!
      sozinha = false
      tremor = 1
      aperta(tecla)
      tocaNota(tecla.nota)
    },
    pinta(tema: Tema) {
      const cores = CORES[tema]
      for (const peca of PECAS) materiais[peca].color.set(cores[peca])
      fole.tecido.pinta(new THREE.Color(cores.fole), new THREE.Color(cores.aresta))
    },
  }
}
