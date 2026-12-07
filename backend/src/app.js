// Importa o framework Express, que ajuda a criar o servidor e gerenciar as rotas da API.
const express = require('express');

// Importa o pacote CORS, que libera o acesso da API para aplicações de outros endereços (como o front-end).
const cors = require('cors');

// Cria a instância principal da aplicação Express, onde configuraremos middlewares e rotas.
const app = express();

// Ativa o CORS globalmente para que qualquer requisição externa permitida possa conversar com a API.
app.use(cors({origin: 'https://maintenance-system-89786.web.app/'}));

// Faz a API entender dados enviados no formato JSON dentro do corpo (body) das requisições.
app.use(express.json());

// Importa os arquivos de rotas responsáveis por cada entidade/assunto do sistema.
const equipmentRouters = require('./routers/equipmentRouters');
const localRouters = require('./routers/localRouters');
const technicianRouters = require('./routers/technicianRouters');
const categoryRouters = require('./routers/categoryRouters');
const workOrderRouters = require('./routers/workOrderRouters');
const userRouters = require('./routers/userRouters');

// Registra cada grupo de rotas sob um caminho base específico na URL da API.
app.use('/equipments', equipmentRouters);
app.use('/locals', localRouters);
app.use('/technicians', technicianRouters);
app.use('/categories', categoryRouters);
app.use('/work-orders', workOrderRouters);
app.use('/users', userRouters);

// Exporta o objeto `app` configurado para ser iniciado em outro arquivo (como o server.js).
module.exports = app;