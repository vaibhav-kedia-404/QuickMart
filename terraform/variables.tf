
variable "kube_context" {
  description = "Kubernetes cluster context"
  type        = string
  default     = "minikube"
}

variable "namespace" {
  description = "QuickMart infrastructure namespace"
  type        = string
  default     = "quickmart-infra"
}

variable "app_name" {
  description = "Application name"
  type        = string
  default     = "quickmart"
}

variable "app_environment" {
  description = "Application environment"
  type        = string
  default     = "production"
}

variable "cpu_quota" {
  description = "Maximum CPU allocation"
  type        = string
  default     = "2"
}

variable "memory_quota" {
  description = "Maximum memory allocation"
  type        = string
  default     = "2Gi"
}
