import * as THREE from 'three'

function tela(largura: number, altura: number) {
  const canvas = document.createElement('canvas')
  canvas.width = largura
  canvas.height = altura
  return { canvas, pincel: canvas.getContext('2d')! }
}

// Celuloide perolado: manchas suaves, multiplicadas pela cor do corpo
export function perolado() {
  const { canvas, pincel } = tela(512, 512)
  pincel.fillStyle = '#e2e2e2'
  pincel.fillRect(0, 0, 512, 512)
  pincel.lineCap = 'round'
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * 512
    const y = Math.random() * 512
    const r = 8 + Math.random() * 26
    const a = Math.random() * Math.PI * 2
    pincel.strokeStyle = Math.random() < 0.55 ? 'rgba(255,255,255,.17)' : 'rgba(70,70,84,.10)'
    pincel.lineWidth = 2 + Math.random() * 8
    pincel.beginPath()
    pincel.moveTo(x, y)
    pincel.quadraticCurveTo(x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(a + 0.9) * r * 1.5, y + Math.sin(a + 0.9) * r * 1.5)
    pincel.stroke()
  }
  const textura = new THREE.CanvasTexture(canvas)
  textura.wrapS = textura.wrapT = THREE.MirroredRepeatWrapping
  textura.colorSpace = THREE.SRGBColorSpace
  textura.anisotropy = 4
  return textura
}

export function letreiro(aoEscrever: () => void) {
  const { canvas, pincel } = tela(1024, 160)
  const textura = new THREE.CanvasTexture(canvas)
  textura.anisotropy = 8
  void document.fonts.load('128px Yellowtail').then(() => {
    pincel.font = '128px Yellowtail, cursive'
    pincel.textAlign = 'center'
    pincel.textBaseline = 'middle'
    pincel.fillStyle = '#fff'
    pincel.fillText('Music Makers', 512, 82)
    textura.needsUpdate = true
    aoEscrever()
  })
  return textura
}

export function sombraDoChao() {
  const { canvas, pincel } = tela(128, 128)
  const degrade = pincel.createRadialGradient(64, 64, 0, 64, 64, 64)
  degrade.addColorStop(0, 'rgba(0,0,0,.42)')
  degrade.addColorStop(0.35, 'rgba(0,0,0,.17)')
  degrade.addColorStop(0.7, 'rgba(0,0,0,.03)')
  degrade.addColorStop(1, 'rgba(0,0,0,0)')
  pincel.fillStyle = degrade
  pincel.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(canvas)
}

// Estúdio de foto: painéis de luz para o metal e o verniz terem o que refletir
export function estudio() {
  const cena = new THREE.Scene()
  cena.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({ color: '#6b6c70', side: THREE.BackSide })))
  const paineis = [
    // largura, altura, x, y, z, brilho
    [16, 7, 0, 13, 5, 5],
    [4, 16, -13, 2, 6, 4],
    [3, 16, 12, 1, 8, 3.2],
    [2, 14, 3.5, 0, 14, 1.6],
    [9, 14, -5, -3, 15, 0.03],
    [6, 12, 9, -2, 13, 0.05],
    [24, 12, 0, -13, 3, 0.12],
    [10, 10, 0, 2, -14, 2],
  ]
  for (const [largura, altura, x, y, z, brilho] of paineis) {
    const cor = new THREE.Color(brilho, brilho, brilho)
    const painel = new THREE.Mesh(new THREE.PlaneGeometry(largura, altura), new THREE.MeshBasicMaterial({ color: cor, side: THREE.DoubleSide }))
    painel.position.set(x, y, z)
    painel.lookAt(0, 0, 0)
    cena.add(painel)
  }
  return cena
}
