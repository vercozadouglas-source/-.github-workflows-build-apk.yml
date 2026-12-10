# -.github-workflows-build-apk.yml


name: Build Herbert Richards APK

on:
  workflow_dispatch:
  push:
    paths:
      - 'Herbert_Richards_Android_APK_projeto.zip'
      - '.github/workflows/build-apk.yml'

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
      - name: Baixar projeto
        uses: actions/checkout@v4

      - name: Configurar Node
        uses: actions/setup-node@v4
        with:
          node-version: 24

      - name: Configurar Java
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 21

      - name: Preparar projeto
        run: |
          unzip -q Herbert_Richards_Android_APK_projeto.zip -d source

      - name: Instalar dependências
        working-directory: source/Herbert_Richards_Android_APK
        run: npm install

      - name: Criar projeto Android
        working-directory: source/Herbert_Richards_Android_APK
        run: npx cap add android

      - name: Sincronizar aplicativo
        working-directory: source/Herbert_Richards_Android_APK
        run: npx cap sync android

      - name: Compilar APK
        working-directory: source/Herbert_Richards_Android_APK/android
        run: |
          chmod +x gradlew
          ./gradlew assembleDebug

      - name: Disponibilizar APK
        uses: actions/upload-artifact@v4
        with:
          name: Herbert-Richards-APK
          path: source/Herbert_Richards_Android_APK/android/app/build/outputs/apk/debug/app-debug.apk
          if-no-files-found: error
