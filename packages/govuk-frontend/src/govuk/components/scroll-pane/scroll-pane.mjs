import { formatErrorMessage } from '../../common/index.mjs'
import { Component } from '../../component.mjs'
import { ElementError, SupportError } from '../../errors/index.mjs'

/**
 * ScrollPane component
 *
 * @preserve
 */
export class ScrollPane extends Component {
  /** @private */
  $content

  /**
   * @param {Element | null} $root - HTML element to use for scroll pane
   */
  constructor($root) {
    super($root)

    // Check for the existence of the content element
    const $content = this.$root.querySelector('.govuk-scroll-pane__content')
    if (!($content instanceof HTMLElement)) {
      throw new ElementError({
        component: ScrollPane,
        element: $content,
        identifier: 'Scroll pane content (`.govuk-scroll-pane__content`)'
      })
    }

    this.$content = $content

    // If ResizeObserver isn't supported, exit early and use the no-JS experience
    if (!('ResizeObserver' in window)) {
      throw new SupportError(
        formatErrorMessage(ScrollPane, 'Support for ResizeObserver required')
      )
    }

    // Set up ResizeObserver
    //
    // This is being used in a sub-optimal way here. Ideally we'd have a single,
    // global ResizeObserver for all scroll pane, which we then attach other
    // ScrollPane instances to. Our current TypeScript setup doesn't seem to
    // like this approach, however, so we're creating an observer per instance.
    const scrollPaneResizeObserver = new window.ResizeObserver((entries) => {
      const entry = entries[0]
      if (ScrollPane.doesContentRequireScroll(entry.target)) {
        this.makeScrollable(entry.target)
      } else {
        this.unmakeScrollable(entry.target)
      }
    })

    // Add the element passed to the module to the ResizeObserver
    scrollPaneResizeObserver.observe(this.$content)

    this.watchScrollPosition(this.$content)
  }

  /**
   * Check whether the contents of the element (scrollWidth) is greater than the
   * rendered client size of the element (clientWidth)
   *
   * @param {Element} $element - HTML element to observe
   * @returns {boolean} - Whether the element contents overflow its bounds
   */
  static doesContentRequireScroll($element) {
    return $element.scrollWidth > $element.clientWidth
  }

  /**
   * Element content overflows its container, make the element focusable and
   * add overflow visuals.
   *
   * @param {Element} $element - Observed HTML element
   */
  makeScrollable($element) {
    // Make this element focusable
    // This is the default (no-JS) experience, so this is here to re-add it if
    // needed, such as if the browser window has been resized.
    $element.setAttribute('tabindex', '0')

    // Add watcher for scroll position
    $element.addEventListener('scroll', () => {
      this.watchScrollPosition($element)
    })

    this.watchScrollPosition($element)
  }

  /**
   * Element content fits into container, remove `tabindex` and
   * overflow visuals.
   *
   * @param {Element} $element - Observed HTML element
   */
  unmakeScrollable($element) {
    // Remove ability to focus container
    $element.removeAttribute('tabindex')

    // Remove classes that add overflow pseudo-elements, if present
    this.$root.classList.remove(
      'govuk-scroll-pane--overflow-left',
      'govuk-scroll-pane--overflow-right'
    )
  }

  /**
   * Watch the element's scroll position and add overflow classes when content
   * is not flush with the left or right sides.
   *
   * @param {Element} $element - HTML element to watch the scroll position of
   */
  watchScrollPosition($element) {
    // How far the element is horizontally scrolled. This is rounded as it can
    // be a subpixel value, but the properties we compare it against
    // (scrollWidth and clientWidth) don't return subpixel values.
    const scrollLeft = Math.round($element.scrollLeft)
    const scrollLeftMax = $element.scrollWidth - $element.clientWidth

    console.log({
      scrollLeft,
      scrollLeftMax: $element.scrollWidth - $element.clientWidth
    })

    // If scrollLeft isn't 0, content is overflowing to the left
    this.$root.classList.toggle(
      'govuk-scroll-pane--overflow-left',
      scrollLeft !== 0
    )

    // If scrollLeft is not equal to scrollWidth - clientWidth, content is
    // overflowing to the right
    this.$root.classList.toggle(
      'govuk-scroll-pane--overflow-right',
      scrollLeft < scrollLeftMax
    )
  }

  /**
   * Name for the component used when initialising using data-module attributes.
   */
  static moduleName = 'govuk-scroll-pane'
}
