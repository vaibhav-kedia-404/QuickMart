
pipeline {
    agent any

    options {
        disableConcurrentBuilds()
        skipDefaultCheckout(true)
        buildDiscarder(logRotator(numToKeepStr: '5'))
        timestamps()
    }

    triggers {
        pollSCM('* * * * *')
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                echo 'Source code checkout completed'
            }
        }

        stage('Environment Verification') {
            steps {
                bat 'node --version'
                bat 'npm.cmd --version'
                bat 'git --version'
            }
        }

        stage('Build') {
            steps {
                bat 'npm.cmd ci'

                dir('backend') {
                    bat 'npm.cmd ci'
                }

                bat 'node --check backend/server.js'
                bat 'node --check backend/routes/userRoutes.js'
                bat 'node --check backend/routes/productRoutes.js'
                bat 'node --check backend/middleware/auth.js'
            }
        }

        stage('Automated Testing') {
            steps {
                bat 'npm.cmd test'
            }
        }

        stage('Package') {
            steps {
                bat 'git archive --format=zip --output=QuickMart-build.zip HEAD'

                archiveArtifacts(
                    artifacts: 'QuickMart-build.zip',
                    fingerprint: true
                )
            }
        }
    }

    post {
        success {
            echo 'QuickMart CI pipeline completed successfully'
        }

        failure {
            echo 'QuickMart CI pipeline failed'
        }

        always {
            echo 'Pipeline execution finished'
        }
    }
}
