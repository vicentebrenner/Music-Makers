import * as THREE from 'three'
import type { montador } from './formas'
import type { Instrumento } from './palco'

type Opcoes = {
  poe: ReturnType<typeof montador>
  // Do cavalete à pestana, e a altura da frente do corpo
  cavalete: number
  pestana: number
  frente: number
  largura: number
  notas: number[]
  toca: (nota: number, espera?: number) => void
  corpo: THREE.Object3D[]
  materiais: { escala: THREE.Material; metal: THREE.Material; corda: THREE.Material; marca: THREE.Material; pestana: THREE.Material }
  casas: number
  redesenha: () => void
}

// O que violão e guitarra têm em comum: escala, trastes, marcações e cordas que vibram
export function encordoa({ poe, cavalete, pestana, frente, largura, notas, toca, corpo, materiais, casas, redesenha }: Opcoes): Pick<Instrumento, 'alvos' | 'toca' | 'passa' | 'move'> {
  const comprimento = pestana - cavalete
  const casa = (n: number) => pestana - comprimento * (1 - 2 ** (-n / 12))
  const fim = casa(casas) - 0.05
  poe(new THREE.BoxGeometry(pestana - fim, largura, 0.07), materiais.escala, (pestana + fim) / 2, 0, frente + 0.045)
  const traste = new THREE.CylinderGeometry(0.011, 0.011, largura - 0.01, 8)
  for (let n = 1; n <= casas; n++) poe(traste, materiais.metal, casa(n), 0, frente + 0.081)
  for (const n of [3, 5, 7, 9, 12, 15, 17].filter((n) => n < casas)) {
    for (const y of n === 12 ? [0.1, -0.1] : [0]) {
      const marca = poe(new THREE.CircleGeometry(0.032, 24), materiais.marca, (casa(n) + casa(n - 1)) / 2, y, frente + 0.082)
      marca.castShadow = false
    }
  }
  poe(new THREE.BoxGeometry(0.04, largura, 0.11), materiais.pestana, pestana + 0.01, 0, frente + 0.055)

  const abre = largura * 0.82
  const cordas = notas.map((nota, i) => {
    const y = abre / 2 - (i * abre) / 5
    const grossura = 0.014 - i * 0.0015
    const objeto = poe(new THREE.CylinderGeometry(grossura, grossura, comprimento, 6).rotateZ(Math.PI / 2), materiais.corda, (pestana + cavalete) / 2, y, frente + 0.115)
    return { objeto, nota, y, forca: 0 }
  })
  // As cordas são finas demais para o dedo: quem recebe o toque é uma faixa invisível por cima
  const faixa = poe(new THREE.PlaneGeometry(comprimento, largura * 1.5), materiais.escala, (pestana + cavalete) / 2, 0, frente + 0.14)
  faixa.visible = false

  const vibra = (i: number) => {
    cordas[i].forca = 1
    redesenha()
  }
  const maisPerto = (y: number) => cordas.reduce((melhor, c, i) => (Math.abs(c.y - y) < Math.abs(cordas[melhor].y - y) ? i : melhor), 0)
  let sozinha = true
  let proxima = 0
  let vez = 0
  let ultima = -1

  return {
    alvos: [faixa, ...corpo],
    move(tempo) {
      if (sozinha && tempo > proxima) {
        proxima = tempo + 260
        vibra([0, 2, 3, 4, 5, 4, 3, 2][vez++ % 8])
      }
      for (const c of cordas) {
        c.objeto.position.y = c.y + Math.sin(tempo * 0.9) * c.forca * 0.016
        c.forca *= 0.955
      }
    },
    toca(alvo, ponto) {
      sozinha = false
      if (alvo === faixa) {
        const i = maisPerto(ponto.y)
        vibra(i)
        toca(cordas[i].nota)
        return
      }
      cordas.forEach((c, i) => {
        vibra(i)
        toca(c.nota, i * 0.03)
      })
    },
    // Só dedilha com o mouse depois de um clique na página: antes disso o navegador não deixa ter som
    passa(alvo, ponto) {
      const i = alvo === faixa ? maisPerto(ponto.y) : -1
      if (i === ultima) return
      ultima = i
      if (i < 0) return
      sozinha = false
      vibra(i)
      if (navigator.userActivation?.hasBeenActive) toca(cordas[i].nota)
    },
  }
}
