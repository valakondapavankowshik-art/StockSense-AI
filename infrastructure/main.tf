terraform {
  required_version = ">= 1.5.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

variable "aws_region" {
  default = "ap-south-1"
}

resource "aws_vpc" "stocksense_vpc" {
  cidr_block = "10.0.0.0/16"
  tags = { Name = "stocksense-vpc" }
}

resource "aws_ecr_repository" "backend" {
  name = "stocksense-backend"
}
