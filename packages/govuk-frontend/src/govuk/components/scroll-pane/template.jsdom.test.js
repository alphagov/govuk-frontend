const { getExamples, render } = require('@govuk-frontend/lib/components')

describe('Scroll pane', () => {
  let examples

  beforeAll(async () => {
    examples = await getExamples('scroll-pane')
  })

  describe('default example', () => {
    beforeAll(() => {
      document.body.innerHTML = render('scroll-pane', examples.default)
    })

    it('renders the data-module attribute', () => {
      const $component = document.querySelector('.govuk-scroll-pane')
      expect($component).toHaveAttribute('data-module', 'govuk-scroll-pane')
    })

    it('renders the content as focusable by default', () => {
      const $content = document.querySelector('.govuk-scroll-pane__content')
      expect($content).toHaveAttribute('tabindex', '0')
    })

    it('renders HTML content', () => {
      const $content = document.querySelector('.govuk-scroll-pane__content')
      expect($content.querySelector('div')).not.toBeNull()
    })
  })

  describe('scrollable table example', () => {
    beforeAll(() => {
      document.body.innerHTML = render(
        'scroll-pane',
        examples['scrollable table']
      )
    })

    it('renders the table within the content', () => {
      const $content = document.querySelector('.govuk-scroll-pane__content')
      expect($content.querySelector('.govuk-table')).not.toBeNull()
    })
  })

  describe('custom options', () => {
    it('renders classes', () => {
      document.body.innerHTML = render('scroll-pane', examples.classes)

      const $component = document.querySelector('.govuk-scroll-pane')
      expect($component).toHaveClass('app-scroll-pane--custom-modifier')
    })

    it('renders attributes', () => {
      document.body.innerHTML = render('scroll-pane', examples.attributes)

      const $component = document.querySelector('.govuk-scroll-pane')
      expect($component).toHaveAttribute('data-attribute', 'my data value')
    })

    it('renders nested components using `call`', () => {
      document.body.innerHTML = render('scroll-pane', {
        callBlock: '<div class="app-nested-component"></div>'
      })

      const $content = document.querySelector('.govuk-scroll-pane__content')
      expect($content.querySelector('.app-nested-component')).not.toBeNull()
    })
  })
})
