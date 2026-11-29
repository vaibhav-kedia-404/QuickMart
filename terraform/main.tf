
terraform {
  required_version = ">= 1.5.0"

  required_providers {
    kubernetes = {
      source  = "hashicorp/kubernetes"
      version = "~> 3.0"
    }
  }
}

provider "kubernetes" {
  config_path    = pathexpand("~/.kube/config")
  config_context = var.kube_context
}

module "quickmart_infrastructure" {
  source = "./modules/quickmart-infrastructure"

  namespace       = var.namespace
  app_name        = var.app_name
  app_environment = var.app_environment
  cpu_quota       = var.cpu_quota
  memory_quota    = var.memory_quota
}
