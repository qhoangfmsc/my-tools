// A thin layer so JavaScript can call the Swift function in reload.swift (Node-API).
#include <node_api.h>

void garden_widget_reload(void);

static napi_value Reload(napi_env env, napi_callback_info info) {
  garden_widget_reload();
  return NULL;
}

NAPI_MODULE_INIT() {
  napi_value reload;
  napi_create_function(env, "reload", NAPI_AUTO_LENGTH, Reload, NULL, &reload);
  napi_set_named_property(env, exports, "reload", reload);
  return exports;
}
