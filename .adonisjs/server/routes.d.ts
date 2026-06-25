import '@adonisjs/core/types/http'

type ParamValue = string | number | bigint | boolean

export type ScannedRoutes = {
  ALL: {
    'home': { paramsTuple?: []; params?: {} }
    'new_account.create': { paramsTuple?: []; params?: {} }
    'new_account.store': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'session.store': { paramsTuple?: []; params?: {} }
    'dashboard': { paramsTuple?: []; params?: {} }
    'payment': { paramsTuple?: []; params?: {} }
    'payment.charge': { paramsTuple?: []; params?: {} }
    'payment.pending': { paramsTuple?: []; params?: {} }
    'payment.status': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'session.destroy.get': { paramsTuple?: []; params?: {} }
    'session.destroy': { paramsTuple?: []; params?: {} }
    'api.sync.targets': { paramsTuple?: []; params?: {} }
    'api.sync': { paramsTuple?: []; params?: {} }
  }
  GET: {
    'home': { paramsTuple?: []; params?: {} }
    'new_account.create': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'dashboard': { paramsTuple?: []; params?: {} }
    'payment': { paramsTuple?: []; params?: {} }
    'payment.pending': { paramsTuple?: []; params?: {} }
    'payment.status': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'session.destroy.get': { paramsTuple?: []; params?: {} }
    'api.sync.targets': { paramsTuple?: []; params?: {} }
  }
  HEAD: {
    'home': { paramsTuple?: []; params?: {} }
    'new_account.create': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'dashboard': { paramsTuple?: []; params?: {} }
    'payment': { paramsTuple?: []; params?: {} }
    'payment.pending': { paramsTuple?: []; params?: {} }
    'payment.status': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'session.destroy.get': { paramsTuple?: []; params?: {} }
    'api.sync.targets': { paramsTuple?: []; params?: {} }
  }
  POST: {
    'new_account.store': { paramsTuple?: []; params?: {} }
    'session.store': { paramsTuple?: []; params?: {} }
    'payment.charge': { paramsTuple?: []; params?: {} }
    'session.destroy': { paramsTuple?: []; params?: {} }
    'api.sync': { paramsTuple?: []; params?: {} }
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}