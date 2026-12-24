import { compileSassString } from '@govuk-frontend/helpers/tests'

describe('components/file-upload', () => {
  let css

  beforeAll(async () => {
    const result = await compileSassString('@use "components/file-upload";')
    css = result.css
  })

  it.each(['hover', 'active', 'focus'])(
    'only applies :%s styles from the label to an enabled button',
    (state) => {
      for (const selector of [
        '.govuk-file-upload-button',
        '.govuk-file-upload-button--empty'
      ]) {
        expect(css).toContain(`${selector}:not(:disabled):${state}`)
        expect(css).not.toContain(`${selector}:${state}`)
      }
    }
  )

  it('prevents text selection when double-clicking the disabled drop zone', () => {
    expect(css).toMatch(
      /\.govuk-file-upload-wrapper--disabled \{[^}]*user-select: none;/
    )
  })
})
