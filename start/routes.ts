/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import { middleware } from '#start/kernel'
import { controllers } from '#generated/controllers'
import router from '@adonisjs/core/services/router'

router.get('/', async ({ auth, response, view }) => {
  if (await auth.check()) {
    return response.redirect().toRoute('dashboard')
  }
  return view.render('pages/home')
}).as('home')

router
  .group(() => {
    router.get('signup', [controllers.NewAccount, 'create'])
    router.post('signup', [controllers.NewAccount, 'store'])

    router.get('login', [controllers.Session, 'create'])
    router.post('login', [controllers.Session, 'store'])
  })
  .use(middleware.guest())

router
  .group(() => {
    router.get('dashboard', [controllers.Dashboard, 'index']).as('dashboard').use(middleware.subscription())
    
    // Payment routes
    router.get('payment', [controllers.Payment, 'show']).as('payment')
    router.post('payment', [controllers.Payment, 'charge']).as('payment.charge')
    router.get('payment/pending', [controllers.Payment, 'pending']).as('payment.pending')
    router.get('payment/status/:id', [controllers.Payment, 'checkStatus']).as('payment.status')

    router.get('logout', [controllers.Session, 'destroy']).as('session.destroy.get')
    router.post('logout', [controllers.Session, 'destroy']).as('session.destroy')
  })
  .use(middleware.auth())

const SyncController = () => import('#controllers/sync_controller')
router.get('/api/sync/targets', [SyncController, 'targets']).as('api.sync.targets')
router.post('/api/sync', [SyncController, 'store']).as('api.sync')
