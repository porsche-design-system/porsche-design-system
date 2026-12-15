# Open Source Software Review Toolkit (ORT)

The OSS Review Toolkit (ORT) aims to assist with the tasks that commonly needs to be performed in the context of license
compliance checks, especially for Free and Open Source Software dependencies.

## FAQ

### When should the ORT - Analyzer be running?

A zipped ORT analysis file, `analyzer-result.yml`, is generated on every first day of month and is sent by GitHub
Actions to OSO automatically.

### How can I run the ORT - Analyzer manually?

Start the `OSS Review Toolkit` workflow with **Run workflow** or `gh workflow run ort.yml --ref main`. A manual run
analyzes and uploads the result as the artifact `ort-analysis`, but does not send it to OSO. To send it as well, e.g.
after a scheduled run failed, tick **Send the result to OSO Jenkins** or add `-f send=true`.

### Which projects does the analysis contain?

Everything the monorepo delivers, as the one OSO project `porsche_design_system`: the root `package.json`, the four
published packages (`packages/components-{js,angular,react,vue}/dist/*-wrapper`), every workspace whose code is built or
copied into them (e.g. `components`, `shared`, `tokens`, `styles/projects/*`, `jsdom-polyfill`, and `assets` for the
CDN), and the Storefront with everything built into it (`examples`, `docs-components`, `story-generator`, `stackblitz`).

The path excludes in `.ort.yml` list only the workspaces that deliver nothing, such as demo apps, build tools and test
helpers. A new workspace is therefore analyzed until it is added there. Never exclude a workspace that a delivered
workspace lists in its `dependencies`: ORT then drops it from the dependency tree together with all of its own
dependencies, so their licenses go missing from the result.

### Where does the OSS notice of OSO go?

Into `OSS_NOTICE` in the repository root, which is the only copy. Every npm package ships that file, and the `prebuild`
of the storefront copies it to `public/assets/compulsory-statement.txt`, the download on its License page.

### Where can I check FOSS status report?

[OSO service desk](https://skyway.porsche.com/jira/plugins/servlet/desk/portal/261)

### Where can I access the list of licenses which can be used in product development lifecycle?

[Porsche License List](https://skyway.porsche.com/confluence/download/attachments/89643039/23112020_Porsche%20Lizenzliste.xlsx?version=2&modificationDate=1611828503000&api=v2)
