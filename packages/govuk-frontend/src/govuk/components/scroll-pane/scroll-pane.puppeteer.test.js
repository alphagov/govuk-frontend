const { render } = require('@govuk-frontend/helpers/puppeteer')
const { getExamples } = require('@govuk-frontend/lib/components')

const contentSelector = '.govuk-scroll-pane__content'

/**
 * Wait for the next frames to be rendered, as ResizeObserver callbacks run as
 * part of rendering
 *
 * @param {import('puppeteer').Page} page - Puppeteer page object
 */
async function waitForNextFrame(page) {
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve))
      })
  )
}

/**
 * Get the state of the scroll pane on the page
 *
 * Waits for the next frames first, so that any pending ResizeObserver
 * callbacks have run
 *
 * @param {import('puppeteer').Page} page - Puppeteer page object
 * @returns {Promise<{ tabindex: string | null, left: boolean, right: boolean }>} Scroll pane state
 */
async function getScrollPaneState(page) {
  await waitForNextFrame(page)

  return page.$eval('.govuk-scroll-pane', ($root) => ({
    tabindex: $root
      .querySelector('.govuk-scroll-pane__content')
      .getAttribute('tabindex'),
    left: $root.classList.contains('govuk-scroll-pane--overflow-left'),
    right: $root.classList.contains('govuk-scroll-pane--overflow-right')
  }))
}

/**
 * Scroll the scroll pane content and wait for the scroll event to be handled
 *
 * @param {import('puppeteer').Page} page - Puppeteer page object
 * @param {'start' | 'middle' | 'end'} position - Position to scroll to
 */
async function scrollPaneTo(page, position) {
  await page.$eval(
    contentSelector,
    ($content, position) =>
      new Promise((resolve) => {
        const max = $content.scrollWidth - $content.clientWidth
        const direction = window.getComputedStyle($content).direction
        const sign = direction === 'rtl' ? -1 : 1

        $content.addEventListener('scroll', () => resolve(), { once: true })
        $content.scrollLeft =
          sign * { start: 0, middle: Math.round(max / 2), end: max }[position]
      }),
    position
  )
}

describe('/components/scroll-pane', () => {
  let examples

  beforeAll(async () => {
    examples = await getExamples('scroll-pane')

    // Use a narrow viewport so the image in the default example overflows
    await page.setViewport({ width: 320, height: 720 })
  })

  describe('when JavaScript is unavailable or fails', () => {
    beforeAll(async () => {
      await page.setJavaScriptEnabled(false)
      await render(page, 'scroll-pane', examples.default)
    })

    afterAll(async () => {
      await page.setJavaScriptEnabled(true)
    })

    it('is focusable', async () => {
      const tabindex = await page.$eval(contentSelector, ($content) =>
        $content.getAttribute('tabindex')
      )

      expect(tabindex).toBe('0')
    })

    it('scrolls overflowing content', async () => {
      const overflowX = await page.$eval(
        contentSelector,
        ($content) => window.getComputedStyle($content).overflowX
      )

      expect(overflowX).toBe('auto')
    })
  })

  describe('when JavaScript is available', () => {
    describe('when content overflows', () => {
      beforeEach(async () => {
        await render(page, 'scroll-pane', examples.default)
      })

      it('is focusable', async () => {
        await expect(getScrollPaneState(page)).resolves.toMatchObject({
          tabindex: '0'
        })
      })

      it('indicates overflow to the right only, when scrolled to the start', async () => {
        await expect(getScrollPaneState(page)).resolves.toMatchObject({
          left: false,
          right: true
        })
      })

      it('indicates overflow to both sides, when scrolled to the middle', async () => {
        await scrollPaneTo(page, 'middle')

        await expect(getScrollPaneState(page)).resolves.toMatchObject({
          left: true,
          right: true
        })
      })

      it('indicates overflow to the left only, when scrolled to the end', async () => {
        await scrollPaneTo(page, 'end')

        await expect(getScrollPaneState(page)).resolves.toMatchObject({
          left: true,
          right: false
        })
      })

      it('indicates overflow to the right only, when scrolled back to the start', async () => {
        await scrollPaneTo(page, 'end')
        await scrollPaneTo(page, 'start')

        await expect(getScrollPaneState(page)).resolves.toMatchObject({
          left: false,
          right: true
        })
      })
    })

    describe('when right-to-left content overflows', () => {
      beforeEach(async () => {
        await render(page, 'scroll-pane', examples.default, {
          beforeInitialisation($root) {
            $root.setAttribute('dir', 'rtl')
          }
        })
      })

      it('indicates overflow to the left only, when scrolled to the start', async () => {
        await expect(getScrollPaneState(page)).resolves.toMatchObject({
          left: true,
          right: false
        })
      })

      describe('when replaceChildren is not supported', () => {
        it('keeps right-to-left content keyboard scrollable without indicators', async () => {
          await expect(
            render(page, 'scroll-pane', examples.default, {
              beforeInitialisation($root) {
                $root.setAttribute('dir', 'rtl')
                delete Element.prototype.replaceChildren
              }
            })
          ).rejects.toMatchObject({
            cause: {
              name: 'SupportError',
              message:
                'govuk-scroll-pane: RTL scroll panes require a newer browser'
            }
          })

          await expect(getScrollPaneState(page)).resolves.toEqual({
            tabindex: '0',
            left: false,
            right: false
          })

          await page.focus(contentSelector)
          await page.keyboard.press('ArrowLeft')
          await page.waitForFunction(
            (selector) => document.querySelector(selector).scrollLeft < 0,
            {},
            contentSelector
          )
        })

        it('still indicates overflow for left-to-right content', async () => {
          await render(page, 'scroll-pane', examples.default, {
            beforeInitialisation() {
              delete Element.prototype.replaceChildren
            }
          })

          await expect(getScrollPaneState(page)).resolves.toMatchObject({
            left: false,
            right: true
          })
        })
      })

      it('indicates overflow to the right only, when scrolled to the end', async () => {
        await scrollPaneTo(page, 'end')

        await expect(getScrollPaneState(page)).resolves.toMatchObject({
          left: false,
          right: true
        })
      })
    })

    describe('when content fits', () => {
      beforeAll(async () => {
        await render(page, 'scroll-pane', examples['with content that fits'])
      })

      it('is not focusable and does not indicate overflow', async () => {
        await expect(getScrollPaneState(page)).resolves.toEqual({
          tabindex: null,
          left: false,
          right: false
        })
      })
    })

    describe('when content changes width', () => {
      beforeEach(async () => {
        await render(page, 'scroll-pane', examples['with content that fits'])
      })

      it('becomes scrollable when content becomes wider than the pane', async () => {
        await page.$eval(`${contentSelector} > *`, ($child) => {
          $child.setAttribute('style', 'width: 2000px')
        })

        await expect(getScrollPaneState(page)).resolves.toEqual({
          tabindex: '0',
          left: false,
          right: true
        })
      })

      it('stops being scrollable when content fits again', async () => {
        await page.$eval(`${contentSelector} > *`, ($child) => {
          $child.setAttribute('style', 'width: 2000px')
        })

        await expect(getScrollPaneState(page)).resolves.toMatchObject({
          tabindex: '0'
        })

        await page.$eval(`${contentSelector} > *`, ($child) => {
          $child.removeAttribute('style')
        })

        await expect(getScrollPaneState(page)).resolves.toEqual({
          tabindex: null,
          left: false,
          right: false
        })
      })
    })

    describe('when the pane is resized', () => {
      beforeEach(async () => {
        await page.setViewport({ width: 320, height: 720 })

        // Give the content a fixed width that fits within the pane's maximum
        // width (960px, capped by `govuk-width-container`) but overflows at
        // narrower viewport widths
        await render(page, 'scroll-pane', examples['with content that fits'], {
          beforeInitialisation($root, { contentSelector }) {
            $root
              .querySelector(`${contentSelector} > *`)
              .setAttribute('style', 'width: 600px')
          },
          context: { contentSelector }
        })
      })

      afterAll(async () => {
        // Restore the viewport for the remaining tests
        await page.setViewport({ width: 320, height: 720 })
      })

      it('stops being scrollable when the pane becomes wider than the content', async () => {
        await page.setViewport({ width: 1200, height: 720 })

        await expect(getScrollPaneState(page)).resolves.toEqual({
          tabindex: null,
          left: false,
          right: false
        })
      })

      it('becomes scrollable when the pane becomes narrower than the content', async () => {
        await page.setViewport({ width: 1200, height: 720 })
        await page.setViewport({ width: 320, height: 720 })

        await expect(getScrollPaneState(page)).resolves.toEqual({
          tabindex: '0',
          left: false,
          right: true
        })
      })
    })

    describe('errors at instantiation', () => {
      it('can throw a SupportError if appropriate', async () => {
        await expect(
          render(page, 'scroll-pane', examples.default, {
            beforeInitialisation() {
              document.body.classList.remove('govuk-frontend-supported')
            }
          })
        ).rejects.toMatchObject({
          cause: {
            name: 'SupportError',
            message:
              'GOV.UK Frontend initialised without `<body class="govuk-frontend-supported">` from template `<script>` snippet'
          }
        })
      })

      it('falls back to keyboard scrolling without indicators if ResizeObserver is not supported', async () => {
        await expect(
          render(page, 'scroll-pane', examples.default, {
            beforeInitialisation() {
              delete window.ResizeObserver
            }
          })
        ).rejects.toMatchObject({
          cause: {
            name: 'SupportError',
            message: 'govuk-scroll-pane: Support for ResizeObserver required'
          }
        })

        const isInitialised = await page.$eval('.govuk-scroll-pane', ($root) =>
          $root.hasAttribute('data-govuk-scroll-pane-init')
        )
        expect(isInitialised).toBe(false)
        await expect(getScrollPaneState(page)).resolves.toEqual({
          tabindex: '0',
          left: false,
          right: false
        })

        await page.focus(contentSelector)
        await page.keyboard.press('ArrowRight')
        await page.waitForFunction(
          (selector) => document.querySelector(selector).scrollLeft > 0,
          {},
          contentSelector
        )
      })

      it('throws when $root is not set', async () => {
        await expect(
          render(page, 'scroll-pane', examples.default, {
            beforeInitialisation($root) {
              $root.remove()
            }
          })
        ).rejects.toMatchObject({
          cause: {
            name: 'ElementError',
            message: 'govuk-scroll-pane: Root element (`$root`) not found'
          }
        })
      })

      it('throws when the content element is missing', async () => {
        await expect(
          render(page, 'scroll-pane', examples.default, {
            beforeInitialisation($root, { selector }) {
              $root.querySelector(selector).remove()
            },
            context: { selector: contentSelector }
          })
        ).rejects.toMatchObject({
          cause: {
            name: 'ElementError',
            message:
              'govuk-scroll-pane: Scroll pane content (`.govuk-scroll-pane__content`) not found'
          }
        })
      })
    })
  })
})
