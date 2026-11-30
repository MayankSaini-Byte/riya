// One serverless function for every /api/admin/* endpoint (see server/router.js).
import { createRouter } from '../../server/router.js'
import audit from '../../handlers/admin/audit.js'
import buildInPublic from '../../handlers/admin/build-in-public.js'
import buildInPublicAttachment from '../../handlers/admin/build-in-public-attachment.js'
import buildInPublicProjects from '../../handlers/admin/build-in-public-projects.js'
import content from '../../handlers/admin/content.js'
import linkPreview from '../../handlers/admin/link-preview.js'
import uploadImage from '../../handlers/admin/upload-image.js'
import users from '../../handlers/admin/users.js'

export default createRouter({
  audit,
  'build-in-public': buildInPublic,
  'build-in-public-attachment': buildInPublicAttachment,
  'build-in-public-projects': buildInPublicProjects,
  content,
  'link-preview': linkPreview,
  'upload-image': uploadImage,
  users,
})
