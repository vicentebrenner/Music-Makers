import * as THREE from 'three'
import { montador } from './formas'
import type { Instrumento } from './palco'
import { tocaBateria, type Peca } from './som'
import { letreiro, purpurina, torneado } from './texturas'

const CORES = {
  claro: { casco: '#f01526', resposta: '#141416', letra: '#ffffff' },
  escuro: { casco: '#7a45ff', resposta: '#f3f0fb', letra: '#4a1fc0' },
}
const CHAO = -2.3
// Batida de rock em oito tempos, só visual, até a pessoa tocar
const BATIDA: Peca[][] = [['bumbo', 'chimbal'], ['chimbal'], ['caixa', 'chimbal'], ['chimbal'], ['bumbo', 'chimbal'], ['bumbo', 'chimbal'], ['caixa', 'chimbal'], ['chimbal', 'surdo']]

export function criaBateria(redesenha: () => void): Instrumento {
  const casco = new THREE.MeshPhysicalMaterial({ map: purpurina(), roughness: 0.3, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide })
  const aro = new THREE.MeshStandardMaterial({ color: '#f1f1f4', metalness: 1, roughness: 0.12 })
  const pele = new THREE.MeshPhysicalMaterial({ color: '#f8f6f1', roughness: 0.5, clearcoat: 0.3 })
  const resposta = new THREE.MeshPhysicalMaterial({ roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.04 })
  const prato = new THREE.MeshStandardMaterial({ map: torneado(), color: '#ffcf62', metalness: 0.8, roughness: 0.26, envMapIntensity: 1.7, side: THREE.DoubleSide })
  const letra = new THREE.MeshStandardMaterial({ map: letreiro(redesenha), transparent: true, roughness: 0.5 })

  const bateria = new THREE.Group()
  const poe = montador(bateria)
  const alvos: THREE.Object3D[] = []
  const pecas = new Map<Peca, { grupo: THREE.Group; prato: boolean; x: number; y: number; forca: number }>()

  const peca = (nome: Peca, x: number, y: number, z: number, inclina: number, tomba = 0, ehPrato = false) => {
    const grupo = new THREE.Group()
    grupo.position.set(x, y, z)
    grupo.rotation.set(inclina, 0, tomba)
    bateria.add(grupo)
    pecas.set(nome, { grupo, prato: ehPrato, x: inclina, y, forca: 0 })
    return grupo
  }
  const toque = (nome: Peca, ...objetos: THREE.Object3D[]) => {
    for (const objeto of objetos) objeto.userData.peca = nome
    alvos.push(...objetos)
  }

  // Aro virado: sobe reto do casco e abre em uma aba
  const aroDe = (raio: number) => {
    const perfil = [[0.015, -0.055], [0.05, -0.055], [0.05, 0.03], [0.085, 0.045], [0.085, 0.065], [0.02, 0.06], [0.015, -0.055]]
    return new THREE.LatheGeometry(perfil.map(([x, y]) => new THREE.Vector2(raio + x, y)), 72)
  }
  const tambor = (nome: Peca, raio: number, altura: number, grupo: THREE.Group, garras: number) => {
    const corpo = poe(new THREE.CylinderGeometry(raio, raio, altura, 48, 1, true), casco, 0, 0, 0, grupo)
    for (const lado of [1, -1]) {
      poe(aroDe(raio), nome === 'bumbo' ? casco : aro, 0, (lado * altura) / 2, 0, grupo)
      const tampa = poe(new THREE.CircleGeometry(raio, 48).rotateX((-lado * Math.PI) / 2), pele, 0, lado * (altura / 2 + 0.005), 0, grupo)
      if (nome === 'bumbo') tampa.material = resposta
      toque(nome, tampa)
    }
    // Afinação: um castelo no meio do casco e o parafuso que puxa os dois aros
    const pecasDaGarra: [THREE.BufferGeometry, number][] = [
      [new THREE.CapsuleGeometry(0.052, Math.min(0.34, altura * 0.42), 6, 14), 0.035],
      [new THREE.CylinderGeometry(0.014, 0.014, altura + 0.08, 8), 0.07],
    ]
    const lugar = new THREE.Matrix4()
    for (const [geo, folga] of pecasDaGarra) {
      const garra = new THREE.InstancedMesh(geo, aro, garras)
      for (let i = 0; i < garras; i++) {
        const a = (i / garras) * Math.PI * 2 + 0.2
        garra.setMatrixAt(i, lugar.makeTranslation(Math.cos(a) * (raio + folga), 0, Math.sin(a) * (raio + folga)))
      }
      garra.castShadow = true
      grupo.add(garra)
    }
    toque(nome, corpo)
  }

  const haste = (de: [number, number, number], ate: [number, number, number], grossura = 0.028) => {
    const a = new THREE.Vector3(...de)
    const b = new THREE.Vector3(...ate)
    const meio = a.clone().lerp(b, 0.5)
    poe(new THREE.CylinderGeometry(grossura, grossura, a.distanceTo(b), 10), aro, meio.x, meio.y, meio.z).quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize())
  }
  const tripe = (x: number, z: number, topo: number) => {
    haste([x, CHAO + 0.35, z], [x, topo, z])
    for (const a of [0.5, 2.6, 4.7]) haste([x, CHAO + 0.75, z], [x + Math.cos(a) * 0.5, CHAO, z + Math.sin(a) * 0.5], 0.022)
  }

  // O bumbo fica deitado, com a pele de resposta para a frente
  const bumbo = peca('bumbo', 0, -1.1, 0, Math.PI / 2)
  tambor('bumbo', 1.18, 1.15, bumbo, 10)
  const marca = poe(new THREE.PlaneGeometry(1.75, 0.274).rotateX(-Math.PI / 2), letra, 0, 0.592, 0, bumbo)
  marca.castShadow = false

  tambor('tom1', 0.58, 0.52, peca('tom1', -0.68, 0.72, 0.18, 0.5, 0.08), 6)
  tambor('tom2', 0.66, 0.6, peca('tom2', 0.72, 0.7, 0.15, 0.5, -0.08), 6)
  for (const x of [-0.45, 0.45]) haste([x * 0.4, 0, -0.1], [x, 0.7, 0], 0.04)
  tambor('surdo', 0.82, 1.1, peca('surdo', 2.05, -1.2, 0.55, 0.16), 8)
  for (const a of [0.3, 2.4, 4.5]) haste([2.05 + Math.cos(a) * 0.9, -1.1, 0.55 + Math.sin(a) * 0.9], [2.05 + Math.cos(a) * 0.95, CHAO, 0.55 + Math.sin(a) * 0.95], 0.032)
  tambor('caixa', 0.72, 0.38, peca('caixa', -1.72, -0.72, 0.75, 0.3), 8)
  tripe(-1.72, 0.75, -0.95)

  const disco = (raio: number, sino: number) =>
    new THREE.LatheGeometry(
      [[0.03, sino], [raio * 0.1, sino * 0.95], [raio * 0.2, sino * 0.42], [raio * 0.55, sino * 0.2], [raio, 0]].map(([x, y]) => new THREE.Vector2(x, y)),
      64,
    )
  const pratos = (nome: Peca, raio: number, x: number, y: number, z: number, inclina: number, tomba: number, dois = false) => {
    const grupo = peca(nome, x, y, z, inclina, tomba, true)
    toque(nome, poe(disco(raio, 0.14), prato, 0, 0, 0, grupo))
    if (dois) toque(nome, poe(disco(raio, 0.14).rotateX(Math.PI), prato, 0, -0.07, 0, grupo))
    poe(new THREE.SphereGeometry(0.05, 12, 8), aro, 0, 0.17, 0, grupo)
    tripe(x, z, y + 0.1)
  }
  pratos('chimbal', 0.66, -2.75, 0.1, 0.35, 0.22, 0, true)
  pratos('ataque', 0.88, -1.95, 1.72, -0.35, 0.42, -0.14)
  pratos('conducao', 1.02, 2.3, 1.45, -0.3, 0.45, 0.16)
  bateria.scale.setScalar(0.93)
  bateria.position.y = -0.1

  const bate = (nome: Peca, forca: number) => {
    pecas.get(nome)!.forca = forca
    redesenha()
  }
  let sozinha = true
  let proxima = 0
  let tempoDaBatida = 0

  return {
    objeto: bateria,
    alvos,
    move(tempo) {
      if (sozinha && tempo > proxima) {
        proxima = tempo + 310
        for (const nome of BATIDA[tempoDaBatida++ % BATIDA.length]) bate(nome, 0.55)
      }
      for (const p of pecas.values()) {
        if (p.forca < 0.002) continue
        p.forca *= p.prato ? 0.965 : 0.86
        if (p.prato) p.grupo.rotation.x = p.x + Math.sin(tempo / 55) * p.forca * 0.2
        else p.grupo.position.y = p.y - p.forca * 0.07
      }
    },
    toca(alvo) {
      const nome = alvo.userData.peca as Peca
      sozinha = false
      bate(nome, 1)
      tocaBateria(nome)
    },
    pinta(tema) {
      const cores = CORES[tema]
      casco.color.set(cores.casco)
      resposta.color.set(cores.resposta)
      letra.color.set(cores.letra)
    },
  }
}
