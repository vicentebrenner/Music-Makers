import * as THREE from 'three'

const DOBRAS = 17
const PONTOS = 20

type Ponto = [y: number, z: number]
type Anel = { contorno: Ponto[]; posicao: number }
type Faixa = { de: Anel; ate: Anel; aresta?: boolean }

// Retângulo de cantos redondos, com 5 pontos em cada canto
function contorno(folga: number) {
  const altura = 2.06 - folga
  const fundo = 0.9 - folga
  const raio = 0.13
  const cantos = [[1, 1], [1, -1], [-1, -1], [-1, 1]]
  return cantos.flatMap(([ladoY, ladoZ], canto) =>
    Array.from({ length: 5 }, (_, i): Ponto => {
      const a = ((1 - canto) * Math.PI) / 2 - (i * Math.PI) / 8
      return [ladoY * (altura - raio) + raio * Math.sin(a), ladoZ * (fundo - raio) + raio * Math.cos(a)]
    }),
  )
}

function malha(faixas: Faixa[], material: THREE.Material, soCantos = false) {
  const vertices = faixas.length * PONTOS * 2
  const indices: number[] = []
  faixas.forEach((_, f) => {
    for (let i = 0; i < PONTOS; i++) {
      if (soCantos && i % 5 === 4) continue
      const base = f * PONTOS * 2
      const seguinte = (i + 1) % PONTOS
      indices.push(base + i, base + PONTOS + i, base + seguinte, base + seguinte, base + PONTOS + i, base + PONTOS + seguinte)
    }
  })
  const geo = new THREE.BufferGeometry()
  const posicoes = new THREE.BufferAttribute(new Float32Array(vertices * 3), 3)
  const cores = new THREE.BufferAttribute(new Float32Array(vertices * 3), 3)
  geo.setAttribute('position', posicoes)
  geo.setAttribute('color', cores)
  geo.setIndex(indices)
  const objeto = new THREE.Mesh(geo, material)
  objeto.castShadow = objeto.receiveShadow = true
  objeto.frustumCulled = false

  return {
    objeto,
    // Abre em leque: as dobras acompanham um arco de comprimento e ângulo dados
    abre(comprimento: number, angulo: number) {
      const raio = comprimento / angulo
      let i = 0
      for (const { de, ate } of faixas) {
        for (const anel of [de, ate]) {
          const seno = Math.sin(anel.posicao * angulo)
          const cosseno = Math.cos(anel.posicao * angulo)
          for (const [y, z] of anel.contorno) posicoes.setXYZ(i++, (raio + y) * seno, (raio + y) * cosseno - raio, z)
        }
      }
      posicoes.needsUpdate = true
      geo.computeVertexNormals()
    },
    pinta(pano: THREE.Color, aresta: THREE.Color) {
      let i = 0
      for (const faixa of faixas) {
        const { r, g, b } = faixa.aresta ? aresta : pano
        for (let j = 0; j < PONTOS * 2; j++) cores.setXYZ(i++, r, g, b)
      }
      cores.needsUpdate = true
    },
  }
}

export function criaFole(pano: THREE.Material, metal: THREE.Material) {
  const fora = contorno(0)
  const dentro = contorno(0.2)
  const cantoneira = contorno(-0.012)
  const dobras: Faixa[] = []
  const cantos: Faixa[] = []
  for (let i = 0; i < DOBRAS; i++) {
    const anel = (forma: Ponto[], parte: number): Anel => ({ contorno: forma, posicao: (i + parte) / DOBRAS })
    const subida = anel(fora, 0.4)
    const descida = anel(fora, 0.6)
    dobras.push({ de: anel(dentro, 0), ate: subida }, { de: subida, ate: descida, aresta: true }, { de: descida, ate: anel(dentro, 1) })
    cantos.push({ de: anel(cantoneira, 0.34), ate: anel(cantoneira, 0.66) })
  }
  return { tecido: malha(dobras, pano), cantos: malha(cantos, metal, true) }
}
