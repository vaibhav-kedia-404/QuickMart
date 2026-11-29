
output "namespace" {
  value = kubernetes_namespace_v1.quickmart.metadata[0].name
}

output "resource_quota" {
  value = kubernetes_resource_quota_v1.quickmart.metadata[0].name
}

output "configmap" {
  value = kubernetes_config_map_v1.quickmart.metadata[0].name
}

output "limit_range" {
  value = kubernetes_limit_range_v1.quickmart.metadata[0].name
}
