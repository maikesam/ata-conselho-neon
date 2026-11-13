# Passo a Passo: Configuração do Google Planilhas e Google Apps Script

Siga os passos abaixo para configurar sua planilha do Google Drive como o banco de dados oficial do sistema de Ata do Conselho de Classe.

---

### Passo 1: Criar uma Nova Planilha no Google Drive
1. Acesse o [Google Drive](https://drive.google.com) ou diretamente [sheets.new](https://sheets.new).
2. Dê um nome para a planilha, por exemplo: **`Banco de Dados - Ata Conselho de Classe`**.

---

### Passo 2: Abrir o Editor do Google Apps Script
1. No menu superior da planilha, clique em **Extensões** > **Apps Script**.
2. Uma nova aba será aberta com o editor de código.
3. Apague todo o conteúdo que estiver no arquivo `Código.gs` (ou `Code.gs`).
4. Abra o arquivo `google-apps-script/Code.gs` deste projeto, copie todo o seu código e cole no editor do Google Apps Script.
5. Pressione `Ctrl + S` (ou clique no ícone de disquete) para salvar o projeto. Renomeie o projeto no topo para **`API Ata Conselho`**.

---

### Passo 3: Executar a Criação Automática das 7 Abas
O código possui uma função que cria e formata automaticamente todas as abas e dados iniciais.
1. No topo do editor do Apps Script, localize a caixa de seleção de funções (ao lado do botão "Depurar").
2. Selecione a função **`setupInitialSheets`**.
3. Clique em **Executar**.
4. O Google solicitará permissão para acessar a planilha:
   - Clique em **Revisar permissões**.
   - Escolha sua conta Google.
   - Clique em **Avançado** (no rodapé do aviso) e depois em **Acessar API Ata Conselho (não seguro)**.
   - Clique em **Permitir**.
5. Aguarde alguns segundos até a mensagem "Execução concluída".
6. Volte à aba da sua planilha: você verá que as **7 abas** foram criadas automaticamente com cabeçalhos azuis em negrito e dados iniciais:
   - `Usuarios` (com login do administrador `admin@escola.com` / `admin123` e professor demo)
   - `Disciplinas` (com as 17 siglas oficiais: `ART`, `BIO`, `M.AP`, `E.FI`, `E.IN`, `FIL`, `FIS`, `GEO`, `HIS`, `ING`, `POR`, `LIT`, `MAT`, `O.TE`, `P.VI`, `QUIM`, `SOC`)
   - `Turmas` (com a turma de exemplo "1ª Série A - Ensino Médio")
   - `Alunos` (com 12 alunos de exemplo ordenados por chamada)
   - `Conselhos` (com o Conselho do 1º Trimestre)
   - `Permissoes`
   - `RegistrosAta`

---

### Passo 4: Implantar o Script como Aplicativo Web (Web App)
1. No topo direito do editor do Apps Script, clique no botão azul **Implantar** > **Nova implantação**.
2. Na janela que abrir, clique na engrenagem ⚙️ (ao lado de "Selecionar tipo") e escolha **App da Web**.
3. Preencha as configurações com atenção:
   - **Descrição:** `API v1 - Ata Conselho`
   - **Executar como:** **`Eu (seu_email@gmail.com)`**
   - **Quem tem acesso:** **`Qualquer pessoa`** *(Essencial para que o Next.js possa ler e gravar dados)*.
4. Clique em **Implantar**.
5. Copie a **URL do app da Web** gerada (algo parecido com:  
   `https://script.google.com/macros/s/AKfycbxXXXXXXXXXXXXXXXXXXXXXXXXXXXX/exec`).

---

### Passo 5: Conectar ao Next.js
1. Na pasta raiz do projeto Next.js (`ata-conselho-escola`), abra o arquivo `.env.local`.
2. Cole a URL copiada:
   ```env
   GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/AKfycbxSUA_URL_AQUI/exec
   ```
3. Pronto! O Next.js usará a rota `/api/sheets` como proxy para se comunicar de forma segura e transparente com sua planilha.

---

### Dica para Atualizações Futuras no Script
Sempre que fizer qualquer alteração no código do Apps Script:
- Clique em **Implantar** > **Gerenciar implantações**.
- Clique no ícone de lápis ✏️ (Editar).
- Em **Versão**, selecione **Nova versão**.
- Clique em **Implantar**.
*(Não altere a URL no `.env.local` ao atualizar versões existentes)*.
