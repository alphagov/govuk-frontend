import { formatErrorMessage } from '../../common/index.mjs'
import { Component } from '../../component.mjs'
import { ElementError, SupportError } from '../../errors/index.mjs'

/**
 * Scroll pane component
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

    const $content = this.$root.querySelector('.govuk-scroll-pane__content')
    if (!($content instanceof HTMLElement)) {
      throw new ElementError({
        component: ScrollPane,
        element: $content,
        identifier: 'Scroll pane content (`.govuk-scroll-pane__content`)'
      })
    }

    this.$content = $content

    // If ResizeObserver isn't supported, throw so the no-JS experience is used
    if (!('ResizeObserver' in window)) {
      throw new SupportError(
        formatErrorMessage(ScrollPane, 'Support for ResizeObserver required')
      )
    }

    const resizeObserver = new window.ResizeObserver(() => this.handleResize())

    resizeObserver.observe(this.$content)

    // Also observe the pane's children, as they can change width without the
    // pane being resized, such as when an image loads or table cells change
    for (const $child of this.$content.children) {
      resizeObserver.observe($child)
    }

    this.$content.addEventListener('scroll', () => this.updateOverflow())
  }

  /**
   * Handle the scroll pane's content being resized
   *
   * Content that overflows the pane is made focusable so keyboard users can
   * scroll it, and indicators are shown on the sides it can be scrolled
   * towards.
   *
   * @private
   */
  handleResize() {
    if (this.isScrollable()) {
      // Focusable is the default (no-JS) experience, so this re-adds it if
      // it was previously removed, such as if the browser window was resized
      this.$content.setAttribute('tabindex', '0')
    } else {
      this.$content.removeAttribute('tabindex')
    }

    this.updateOverflow()
  }

  /**
   * Check whether the content is wider than the scroll pane
   *
   * @private
   * @returns {boolean} Whether the content overflows the scroll pane
   */
  isScrollable() {
    return this.$content.scrollWidth > this.$content.clientWidth
  }

  /**
   * Show overflow indicators on the sides where content is not flush with the
   * edge of the scroll pane
   *
   * @private
   */
  updateOverflow() {
    const scrollLeftMax = this.$content.scrollWidth - this.$content.clientWidth

    // How far the content is horizontally scrolled. This is rounded as it can
    // be a subpixel value, but the properties we compare it against
    // (scrollWidth and clientWidth) don't return subpixel values.
    let scrollLeft = Math.round(this.$content.scrollLeft)

    // Right-to-left content starts scrolled to the right. Modern browsers give
    // a `scrollLeft` of 0 at that point, decreasing to `-scrollLeftMax` as it
    // scrolls left, so offset it to measure from the left instead.
    //
    // This assumes the standard behaviour. Chromium before version 86 already
    // measures from the left (from 0 to `scrollLeftMax`), which isn't handled.
    if (window.getComputedStyle(this.$content).direction === 'rtl') {
      scrollLeft += scrollLeftMax
    }

    this.$root.classList.toggle(
      'govuk-scroll-pane--overflow-left',
      scrollLeft > 0
    )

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
