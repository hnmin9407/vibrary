import type { ImageEl } from '../../model/types'
import { LOGO_SLOT } from '../../model/layout'
import { pickFile } from '../../actions'
import { Section } from '../Section'
import { LogoFields } from '../LogoFields'
import { PhotoField } from '../PhotoField'

export const LogoPanel = ({ el }: { el: ImageEl }) => (
  <Section title="로고">
    <PhotoField src={el.src} fit={el.fit} pick={() => pickFile({ replace: el.id })} />
    {el.slot === LOGO_SLOT && <LogoFields />}
  </Section>
)
