/** 올린 이미지를 줄이고 압축하기 */
export default async ({ page, t }) => {
  const squeezed = await page.evaluate(async () => {
    const { readImage, shareable } = await import('/src/storage/imageFile.ts')
    const read = async clear => {
      const canvas = Object.assign(document.createElement('canvas'), { width: 3000, height: 1500 })
      const pen = canvas.getContext('2d')
      for (let x = 0; x < 3000; x += 10) {
        pen.fillStyle = `hsl(${x % 360} 60% 60%)`
        pen.fillRect(x, 0, 10, clear ? 700 : 1500)
      }
      const blob = await new Promise(done => canvas.toBlob(done))
      return readImage(new File([blob], 'a.png', { type: 'image/png' }))
    }
    const [solid, clear] = [await read(false), await read(true)]
    const kind = src => src.slice(5, src.indexOf(';'))
    return { solid: kind(solid.src), w: solid.w, clear: kind(clear.src), shared: kind(await shareable(clear.src)) }
  })
  t(
    '올린 이미지는 줄여서 압축하고, 투명한 곳은 지킴',
    squeezed.w === 2160 && squeezed.solid === 'image/jpeg' && squeezed.clear === 'image/webp',
    squeezed
  )
  t('내보낼 때는 PNG로', squeezed.shared === 'image/png', squeezed)
}
