import Phaser from 'phaser'

export const ATLAS = 'battle'

export class ImagePool {
  private used = 0
  private images: Phaser.GameObjects.Image[] = []
  private previous = 0

  constructor(private scene: Phaser.Scene, private layer: Phaser.GameObjects.Layer) {}

  begin() {
    this.previous = this.used
    this.used = 0
  }

  get(frame: string, x: number, y: number, width: number, height: number, texture = ATLAS) {
    let image = this.images[this.used]
    if (!image) {
      image = this.scene.add.image(0, 0, texture, frame)
      this.layer.add(image)
      this.images.push(image)
    }
    this.used++
    if (image.texture.key !== texture) image.setTexture(texture, frame)
    else if (image.frame.name !== frame) image.setFrame(frame)
    return image.setVisible(true).setPosition(x, y).setDisplaySize(width, height)
      .setAlpha(1).setRotation(0).setFlipX(false).clearTint()
  }

  end() {
    for (let i = this.used; i < this.previous; i++) this.images[i].setVisible(false)
  }
}
