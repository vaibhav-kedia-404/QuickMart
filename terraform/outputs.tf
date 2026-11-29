
output "namespace" {
  description = "Provisioned Kubernetes namespace"
  value       = module.quickmart_infrastructure.namespace
}

output "resource_quota" {
  description = "Provisioned resource quota"
  value       = module.quickmart_infrastructure.resource_quota
}

output "configmap" {
  description = "Provisioned application ConfigMap"
  value       = module.quickmart_infrastructure.configmap
}

output "limit_range" {
  description = "Provisioned container resource limits"
  value       = module.quickmart_infrastructure.limit_range
}
