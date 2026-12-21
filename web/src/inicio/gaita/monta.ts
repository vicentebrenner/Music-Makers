import * as THREE from 'three'
import type { Tema } from '../../preferencias/contexto'
import { criaFole } from './fole'
import { abaula, caixa, chapa, rasgo } from './formas'
import { estudio, letreiro, perolado, sombraDoChao } from './texturas'

const CORES = {
  claro: { corpo: '#f4f2ee', metal: '#e4e4ea', pano: '#1a1b20', branca: '#f3f0ea', preta: '#121215', couro: '#1b1a1a', botao: '#ffffff', letra: '#17181c', fole: '#1b1c21', aresta: '#f06a20' },
  escuro: { corpo: '#17171a', metal: '#e6e4e2', pano: '#8f1420', branca: '#efeae0', preta: '#0c0c0e', couro: '#161414', botao: '#f3ece2', letra: '#8f1420', fole: '#8e121d', aresta: '#141416' },
}
const PECAS = ['corpo', 'metal', 'pano', 'branca', 'preta', 'couro', 'botao', 'letra'] as const

const ALTURA = 4.3
const TECLAS_BRANCAS = 24
const NOTA_MAIS_GRAVE = 53
const SEMITONS = [0, 2, 4, 6, 7, 9, 11]

type Tecla = { objeto: THREE.Mesh; nota: number; z: number; pressao: number; alvo: number }
export type GaitaMontada = ReturnType<typeof montaGaita>

export function montaGaita(canvas: HTMLCanvasElement, aoTocar: (nota: number) => void) {
  const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches
  const celular = innerWidth < 800
  const fim = new AbortController()

  const renderizador = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderizador.toneMapping = THREE.NeutralToneMapping
  renderizador.shadowMap.enabled = true
  renderizador.shadowMap.type = THREE.PCFShadowMap
  let nitidez = Math.min(devicePixelRatio, celular ? 2 : 1.75)
  renderizador.setPixelRatio(nitidez)

  const cena = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 60)
  const ambiente = new THREE.PMREMGenerator(renderizador).fromScene(estudio(), 0.02)
  cena.environment = ambiente.texture
  cena.environmentIntensity = 0.8

  const luz = new THREE.DirectionalLight('#fff', 2.3)
  luz.position.set(-4, 6, 8)
  luz.castShadow = true
  luz.shadow.mapSize.setScalar(celular ? 1024 : 2048)
  luz.shadow.radius = 5
  luz.shadow.bias = -0.0006
  luz.shadow.normalBias = 0.02
  Object.assign(luz.shadow.camera, { left: -4.5, right: 4.5, top: 4, bottom: -4, near: 2, far: 20 })
  const contraluz = new THREE.DirectionalLight('#fff', 1.4)
  contraluz.position.set(6, 3, -3)
  cena.add(luz, contraluz)

  let mudou = true
  const materiais = {
    corpo: new THREE.MeshPhysicalMaterial({ map: perolado(), roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 0.22, iridescenceIOR: 1.35 }),
    metal: new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.2, side: THREE.DoubleSide }),
    pano: new THREE.MeshStandardMaterial({ roughness: 1 }),
    branca: new THREE.MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.12 }),
    preta: new THREE.MeshPhysicalMaterial({ roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.1 }),
    couro: new THREE.MeshStandardMaterial({ roughness: 0.6 }),
    botao: new THREE.MeshPhysicalMaterial({ roughness: 0.2, clearcoat: 1 }),
    letra: new THREE.MeshStandardMaterial({ map: letreiro(() => (mudou = true)), transparent: true, roughness: 0.35, metalness: 0.3 }),
    fole: new THREE.MeshStandardMaterial({ roughness: 0.62, vertexColors: true, side: THREE.DoubleSide }),
  }

  const giro = new THREE.Group()
  const gaita = new THREE.Group()
  const baixos = new THREE.Group()
  cena.add(giro.add(gaita.add(baixos)))
  const poe = (geo: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, pai = gaita) => {
    const objeto = new THREE.Mesh(geo, material)
    objeto.position.set(x, y, z)
    objeto.castShadow = objeto.receiveShadow = true
    pai.add(objeto)
    return objeto
  }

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

  const chao = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), new THREE.MeshBasicMaterial({ map: sombraDoChao(), transparent: true, depthWrite: false }))
  chao.rotation.x = -Math.PI / 2
  chao.position.y = -2.62
  cena.add(chao)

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
      mudou = true
    }, 260)
  }

  const mouse = { x: 0, y: 0 }
  const olhar = { x: 0, y: 0 }
  let sozinha = true
  let tremor = 0
  let proximoAcorde = 900

  const move = (tempo: number) => {
    const onda = Math.sin(tempo / 1300)
    tremor *= 0.97
    abre(1.72 + onda * 0.42 + tremor * 0.12 * Math.sin(tempo / 160), 0.17 + onda * 0.1)
    olhar.x += (mouse.x - olhar.x) * 0.06
    olhar.y += (mouse.y - olhar.y) * 0.06
    if (sozinha && tempo > proximoAcorde) {
      proximoAcorde = tempo + 700 + Math.random() * 700
      const tonica = NOTA_MAIS_GRAVE + 2 + Math.floor(Math.random() * 28)
      teclas.filter(({ nota }) => [0, 4, 7].includes(nota - tonica)).forEach(aperta)
    }
  }

  // Aparelho lento: baixa a nitidez aos poucos até a animação ficar lisa
  let anterior = 0
  let quadros = 0
  let soma = 0
  const poupa = (tempo: number) => {
    const duracao = tempo - anterior
    anterior = tempo
    if (duracao > 200) return
    soma += duracao
    if (++quadros < 45) return
    if (soma / quadros > 22 && nitidez > 1) {
      nitidez = Math.max(1, nitidez * 0.8)
      renderizador.setPixelRatio(nitidez)
    }
    quadros = soma = 0
  }

  const quadro = (tempo: number) => {
    if (semMovimento && !mudou) return
    mudou = false
    if (!semMovimento) {
      move(tempo)
      poupa(tempo)
    }
    for (const tecla of teclas) {
      if (tecla.pressao === tecla.alvo) continue
      const falta = tecla.alvo - tecla.pressao
      tecla.pressao = semMovimento || Math.abs(falta) < 0.01 ? tecla.alvo : tecla.pressao + falta * 0.35
      tecla.objeto.position.z = tecla.z - tecla.pressao * 0.06
      tecla.objeto.rotation.y = -tecla.pressao * 0.05
    }
    giro.rotation.set(0.1 + olhar.y * 0.14, -0.2 + olhar.x * 0.42 + (semMovimento ? 0 : Math.min(0.5, scrollY / 1600)), 0)
    renderizador.render(cena, camera)
  }

  const tamanho = new ResizeObserver(() => {
    const { clientWidth, clientHeight } = canvas
    if (!clientWidth) return
    renderizador.setSize(clientWidth, clientHeight, false)
    const meiaAltura = Math.tan(THREE.MathUtils.degToRad(12))
    camera.aspect = clientWidth / clientHeight
    camera.position.set(0, 0.35, Math.max(2.75, 3.25 / camera.aspect) / meiaAltura + 1)
    camera.lookAt(0, -0.12, 0)
    camera.updateProjectionMatrix()
    mudou = true
    quadro(anterior)
  })
  tamanho.observe(canvas)

  // Fora da tela, para de desenhar
  const visivel = new IntersectionObserver(([{ isIntersecting }]) => renderizador.setAnimationLoop(isIntersecting ? quadro : null))
  visivel.observe(canvas)

  addEventListener(
    'pointermove',
    (e) => {
      mouse.x = e.clientX / innerWidth - 0.5
      mouse.y = e.clientY / innerHeight - 0.5
    },
    { passive: true, signal: fim.signal },
  )

  const mira = new THREE.Raycaster()
  canvas.addEventListener(
    'click',
    (e) => {
      const area = canvas.getBoundingClientRect()
      const ponto = new THREE.Vector2(((e.clientX - area.left) / area.width) * 2 - 1, 1 - ((e.clientY - area.top) / area.height) * 2)
      mira.setFromCamera(ponto, camera)
      const acerto = mira.intersectObjects(teclas.map(({ objeto }) => objeto))[0]
      const tecla = teclas.find(({ objeto }) => objeto === acerto?.object)
      if (!tecla) return
      sozinha = false
      tremor = 1
      mudou = true
      aperta(tecla)
      aoTocar(tecla.nota)
    },
    { signal: fim.signal },
  )

  return {
    pinta(tema: Tema) {
      const cores = CORES[tema]
      for (const peca of PECAS) materiais[peca].color.set(cores[peca])
      const pano = new THREE.Color(cores.fole)
      const aresta = new THREE.Color(cores.aresta)
      fole.tecido.pinta(pano, aresta)
      mudou = true
    },
    desmonta() {
      fim.abort()
      tamanho.disconnect()
      visivel.disconnect()
      renderizador.setAnimationLoop(null)
      cena.traverse((objeto) => {
        if (!(objeto instanceof THREE.Mesh)) return
        objeto.geometry.dispose()
        objeto.material.map?.dispose()
        objeto.material.dispose()
      })
      ambiente.dispose()
      renderizador.dispose()
    },
  }
}
