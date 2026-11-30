// One serverless function for every /api/public/* endpoint (see server/router.js).
import { createRouter } from '../../server/router.js'
import buildInPublic from '../../handlers/public/build-in-public.js'
import buildInPublicAttachment from '../../handlers/public/build-in-public-attachment.js'
import content from '../../handlers/public/content.js'

export default createRouter({
  'build-in-public': buildInPublic,
  'build-in-public-attachment': buildInPublicAttachment,
  content,
})
