# Sistema de manutenção de equipamentos

Sistema de controle de equipamentos, locais, técnicos, categorias e ordens de serviço.

## Perfis de acesso

Os perfis são custom claims do Firebase Authentication:

- `admin`: consulta e altera os recursos e administra os usuários.
- `editor`: consulta e altera equipamentos, locais, técnicos, categorias e ordens de serviço.
- `viewer`: consulta os recursos, sem permissão para alterá-los.

Usuários sem a claim `role` são tratados como `viewer`. O backend verifica o ID Token e aplica as permissões; esconder ações na interface não substitui essa validação.

Administradores também podem ativar ou inativar contas na tela **Usuários**. Contas inativas não podem autenticar ou acessar a API. Um administrador não pode inativar a própria conta nem o último administrador ativo.

## Primeiro administrador

O backend usa Firebase Admin com Application Default Credentials. Configure essas credenciais no ambiente local (por exemplo, com `GOOGLE_APPLICATION_CREDENTIALS` ou `gcloud auth application-default login`) e defina `INITIAL_ADMIN_EMAIL` e `INITIAL_ADMIN_PASSWORD` no arquivo local `backend/.env`, que não deve ser versionado.

Na pasta `backend`, execute:

```sh
npm run create-admin
```

O comando cria essa conta no Firebase se ainda não existir e atribui a claim `admin`; se a conta já existir, apenas atualiza o perfil. Remova as variáveis de bootstrap do `.env` após o uso. A entrada `create-admin` de `package.json` também pode ser removida depois, mas mantê-la facilita repetir o setup em outro ambiente.

Depois, saia e entre novamente no frontend para receber a claim. Administradores podem cadastrar novas contas pela opção **Usuários** dentro do sistema. O formulário de registro não fica disponível na tela de login.