// One serverless function for every /api/auth/* endpoint (see server/router.js).
import { createRouter } from '../../server/router.js'
import login from '../../handlers/auth/login.js'
import logout from '../../handlers/auth/logout.js'
import session from '../../handlers/auth/session.js'

export default createRouter({ login, logout, session })
