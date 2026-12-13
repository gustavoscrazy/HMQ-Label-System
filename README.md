<img width="512" height="512" alt="gemini-svg" src="https://github.com/user-attachments/assets/d8979bf7-13e5-4186-862c-a72d33af00ca" />


# HMQ Label System

Sistema desktop para gerenciamento e geração de etiquetas, desenvolvido para auxiliar na organização e identificação de produtos e materiais no ambiente farmacêutico.


## Sobre o projeto

O **HMQ Label System** é uma aplicação desenvolvida para Windows, utilizando tecnologias web integradas ao Electron. O projeto busca oferecer uma interface prática e intuitiva para facilitar a criação e utilização de etiquetas.

A aplicação foi desenvolvida com foco nas necessidades operacionais do ambiente farmacêutico, visando contribuir para a padronização, identificação e organização dos materiais.

## Tecnologias utilizadas

- **React** – construção da interface.
- **TypeScript** – tipagem e organização do código.
- **Vite** – ferramenta de desenvolvimento e compilação.
- **Tailwind CSS** – estilização da interface.
- **Electron** – execução como aplicativo desktop.
- **Electron Builder** – empacotamento e geração do executável para Windows.

## Requisitos

Para executar o projeto em ambiente de desenvolvimento:

- Node.js 22 ou superior.
- npm.
- Git (opcional).

## Instalação e execução

Clone o repositório:

```bash
git clone https://github.com/gustavoscrazy/HMQ-Label-System.git
```

Entre na pasta do projeto:

```bash
cd HMQ-Label-System
```

Instale as dependências:

```bash
npm ci
```

Execute em ambiente de desenvolvimento:

```bash
npm run dev
```

## Compilação para Windows

Para gerar a versão desktop:

```bash
npm run electron:build
```

Após a compilação, os arquivos serão disponibilizados na pasta:

```text
release/
```

O executável portátil para Windows será gerado com o nome:

```text
HMQ Label System [versão].exe
```

## Downloads

As versões compiladas do aplicativo podem ser encontradas na seção **Releases** deste repositório:

https://github.com/gustavoscrazy/HMQ-Label-System/releases

Os executáveis são disponibilizados para Windows 64 bits (x64).

## Compilação automatizada

O projeto utiliza GitHub Actions para automatizar a compilação do aplicativo.

O processo pode ser iniciado manualmente pela aba Actions ou automaticamente mediante o envio de uma tag de versão no formato `v*`.

Exemplo:

```bash
git tag v1.0.3
git push origin v1.0.3
```

Após a execução bem-sucedida, o executável é disponibilizado na respectiva Release do GitHub.

## Licença

Este projeto está licenciado sob a licença **MIT**.

Consulte o arquivo [LICENSE](LICENSE) para obter mais informações.

## Autor

**Gustavo Soares**

Desenvolvimento e manutenção do HMQ Label System.

---

*HMQ Label System — Organização, identificação e praticidade no ambiente farmacêutico.*
