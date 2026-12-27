/** 파일 고르는 창을 연다. 고르지 않으면 빈 목록 */
export const pickFiles = (options: { accept: string; multiple?: boolean }) =>
  new Promise<File[]>(resolve => {
    const input = Object.assign(document.createElement('input'), { type: 'file', ...options })
    input.onchange = () => resolve([...(input.files ?? [])])
    input.oncancel = () => resolve([])
    input.click()
  })
