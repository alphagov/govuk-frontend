const { compileSassString } = require('@govuk-frontend/helpers/tests')
const { sassNull } = require('sass-embedded')

// Create a mock warn function that we can use to override the native @warn
// function, that we can make assertions about post-render.
const mockWarnFunction = jest.fn().mockReturnValue(sassNull)

const sassConfig = {
  logger: {
    warn: mockWarnFunction
  }
}

describe('button deprecated variables', () => {
  it.each([
    ['$govuk-button-background-colour', 'button'],
    ['$govuk-button-text-colour', 'button-text'],
    ['$govuk-inverse-button-background-colour', 'inverse-button'],
    ['$govuk-inverse-button-text-colour', 'inverse-button-text']
  ])(
    'returns the equivalent brand colour for `%s`',
    async (variable, expected) => {
      const sass = `
      @use "base" as * with (
        ${variable}: blue
      );

      @use "components/button";
    `

      await compileSassString(sass, sassConfig)

      // Expect our mocked @warn function to have been called once with a single
      // argument, which should be the deprecation notice
      expect(mockWarnFunction).toHaveBeenCalledWith(
        'Button colours should now be configured using the Functional colour map. ' +
          `e.g. update \`${variable}: blue;\` to \`$govuk-functional-colours: ( ${expected}: blue );\`. ` +
          `To silence this warning, update $govuk-suppressed-warnings with key: "button-sass-variables"`,
        expect.anything()
      )
    }
  )
})
