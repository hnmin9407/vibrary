import type { ButtonHTMLAttributes, ReactNode } from 'react'

interface TileProps extends Pick<ButtonHTMLAttributes<HTMLButtonElement>, 'onMouseEnter' | 'onMouseLeave'> {
  name: string
  on?: boolean
  onClick: () => void
  children: ReactNode
}
/** 그림 아래에 이름이 있는 단추 */
export const Tile = ({ name, on, children, ...rest }: TileProps) => (
  <button className="tile" aria-pressed={on} {...rest}>
    <i>{children}</i>
    {name}
  </button>
)
