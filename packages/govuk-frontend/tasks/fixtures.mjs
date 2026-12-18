import { nunjucksEnv } from '@govuk-frontend/lib/components'
import { components, files, task } from '@govuk-frontend/tasks'
import { series } from 'gulp'

/**
 * Component fixtures and macro options (for watch)
 *
 * @type {import('@govuk-frontend/tasks').TaskFunction}
 */
export const compile = (options) =>
  series(
    /**
     * Generate GOV.UK Frontend fixtures.json from ${componentName}.yaml
     */
    task.create('compile:fixtures', () =>
      components.generateFixtures('**/*.yaml', options)
    ),

    task.create('compile:page-template-fixtures', () => {
      const env = nunjucksEnv([options.srcPath])
      const examples = [
        { name: 'default', options: {} },
        {
          name: 'custom language and asset path',
          options: { htmlLang: 'cy', assetPath: '/custom-assets' }
        }
      ]
      const fixtures = examples.map((example) => ({
        ...example,
        html: env.render('govuk/template.njk', example.options).trim()
      }))

      return files.write('govuk/template-fixtures.json', {
        destPath: options.destPath,
        async fileContents() {
          return JSON.stringify({ fixtures }, null, 4)
        }
      })
    }),

    /**
     * Generate GOV.UK Frontend macro-options.json from ${componentName}.yaml
     */
    task.create('compile:macro-options', () =>
      components.generateMacroOptions('**/*.yaml', options)
    )
  )
