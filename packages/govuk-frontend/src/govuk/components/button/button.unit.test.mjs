import {
  compileSassString,
  configureGOVUKFrontend
} from '@govuk-frontend/helpers/tests'

describe('components/button', () => {
  describe.each([
    [
      'import',
      `
      @import "base";
      @import "components/button";
    `
    ],
    ['use', `@use "components/button";`]
  ])('with `@%s`', (type, sass) => {
    it('provides a fallback for the inverse button text colour', async () => {
      const { css } = await compileSassString(sass)

      expect(css).toMatch(
        /\.govuk-button--inverse,[^{]+\{\s*color: #1d70b8;\s*color: var\(--govuk-brand-colour, #1d70b8\);/
      )
    })

    it('uses the configured brand colour for the fallback', async () => {
      const { css } = await compileSassString(`
        ${configureGOVUKFrontend(type, {
          '$govuk-functional-colours': '(brand: rebeccapurple)'
        })}
        ${sass}
      `)

      expect(css).toMatch(
        /\.govuk-button--inverse,[^{]+\{\s*color: rebeccapurple;\s*color: var\(--govuk-brand-colour, rebeccapurple\);/
      )
    })

    it('outputs a plain inverse button text colour only once', async () => {
      const { css } = await compileSassString(`
        ${configureGOVUKFrontend(type, {
          '$govuk-inverse-button-text-colour': '#0b0c0c'
        })}
        ${sass}
      `)

      expect(css).toMatch(
        /\.govuk-button--inverse,[^{]+\{\s*color: #0b0c0c;\s*\}/
      )
    })
  })
})
