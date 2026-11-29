
terraform {
  required_providers {
    kubernetes = {
      source = "hashicorp/kubernetes"
    }
  }
}

resource "kubernetes_namespace_v1" "quickmart" {
  metadata {
    name = var.namespace

    labels = {
      application = var.app_name
      managed-by  = "terraform"
    }
  }
}

resource "kubernetes_resource_quota_v1" "quickmart" {
  metadata {
    name      = "quickmart-quota"
    namespace = kubernetes_namespace_v1.quickmart.metadata[0].name
  }

  spec {
    hard = {
      "limits.cpu"    = var.cpu_quota
      "limits.memory" = var.memory_quota
      "pods"          = "10"
    }
  }
}

resource "kubernetes_limit_range_v1" "quickmart" {
  metadata {
    name      = "quickmart-limits"
    namespace = kubernetes_namespace_v1.quickmart.metadata[0].name
  }

  spec {
    limit {
      type = "Container"

      default = {
        cpu    = "500m"
        memory = "256Mi"
      }

      default_request = {
        cpu    = "100m"
        memory = "128Mi"
      }
    }
  }
}

resource "kubernetes_config_map_v1" "quickmart" {
  metadata {
    name      = "quickmart-infra-config"
    namespace = kubernetes_namespace_v1.quickmart.metadata[0].name
  }

  data = {
    APP_NAME = var.app_name
    NODE_ENV = var.app_environment
    PORT     = "5003"
  }
}
