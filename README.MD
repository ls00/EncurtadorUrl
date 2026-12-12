# Encurta

Aplicação web para transformar URLs longas em links curtos e fáceis de compartilhar.

Este projeto foi desenvolvido para um desafio técnico de entrevista Dev Full Stack.

![Interface do Encurta](frontend/assets/image.png)

## Recursos

- Encurtamento e redirecionamento de links.
- Tema claro e escuro.
- Ação para copiar o link curto.
- Histórico recente salvo no navegador.
- Armazenamento em memória ou persistência opcional com MongoDB.

## Fluxo da aplicação

O frontend envia a URL à API, que cria um identificador curto e guarda o destino. Ao acessar o link curto, o servidor redireciona para a URL original.

![Diagrama do fluxo de requisição](<system design/fluxo request.svg>)

## Executar localmente

Requer Node.js.

```bash
cd backend
npm install
npm start
```

Abra [http://localhost:3000](http://localhost:3000). Sem configuração adicional, os links ficam em memória e são perdidos ao reiniciar o servidor.

Para persistir links com MongoDB, defina `MONGO_URI` antes de iniciar o servidor. No PowerShell:

```powershell
$env:MONGO_URI = "mongodb://localhost:27017/encurtador"
npm start
```
