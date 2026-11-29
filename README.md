# Muralia

Agenda acadêmica compartilhada para a turma piloto do **1º ano de Ciência da Computação** (projeto independente da universidade).

O aluno abre o site diretamente em **Minha semana**, sem precisar criar conta, e responde imediatamente a três perguntas:
1. Qual é a próxima aula e em que sala?
2. O que vence primeiro?
3. Onde está o material?

---

## Como rodar localmente

```bash
npm install
npm run dev
```

Abra `http://localhost:3000`. A configuração do Firebase provisionado fica em `firebase-applet-config.json`.

### Testes automatizados da lógica

```bash
npx --yes tsx --test src/utils/dateUtils.test.ts src/utils/csvImport.test.ts src/utils/filters.test.ts
```

---

## Firebase Authentication, Firestore e conta do representante

O projeto já está conectado ao **Firebase Authentication (Google)** e ao **Cloud Firestore** com regras publicadas em `firestore.rules`:

- **Leitura pública controlada:** qualquer aluno abre o mural sem login e lê os documentos de `/mural_items` marcados com `isPublic == true`.
- **Escrita restrita no servidor:** criar, editar ou excluir registros só é permitido por contas Google com e-mail verificado autorizadas em `firestore.rules` (`netofeiertag@gmail.com` como representante inicial ou qualquer UID registrado em `/representatives/{uid}`).
- **Autorizar outro representante por UID:** após entrar em **Representante**, use o formulário **Autorizar outro UID de representante** (ou crie `/representatives/{uid}` no Firebase Console).

---

## Como carregar os 15 registros de exemplo

1. Clique em **Representante** no topo do site e faça login com sua conta Google autorizada (`netofeiertag@gmail.com`).
2. Clique em **Carregar 15 exemplos no Firestore** (disponível enquanto a coleção estiver vazia).
3. Os 15 registros de Cálculo, Geometria Analítica, Programação em C, Álgebra Linear e ICC (com troca de sala e links reais em `/public/materiais/`) são gravados no Firestore com prazos fixos — depois de salvos, os prazos não mudam sozinhos.
4. Você também pode testar **Importar planilha** usando o arquivo modelo (`public/modelo-muralia.csv`) ou o botão **Testar exemplo com erros e duplicatas**.

---

## Roteiro de demonstração em dois aparelhos

1. **Aparelho A (aluno, celular ou notebook):** abra a URL da Muralia sem fazer login. Observe em **Minha semana** que a *Lista 4 — Vetores, Produto Escalar e Retas* (Geometria Analítica) está abaixo de Programação em C e Cálculo.
2. **Aparelho B (representante):** acesse **Representante**, entre com a conta Google autorizada, clique em **Editar** na *Lista 4 — Vetores, Produto Escalar e Retas*, antecipe a data de entrega para amanhã às `18:00` e salve.
3. **Aparelho A (aluno):** atualize a página (ou observe a atualização em tempo real). A lista de Geometria Analítica sobe imediatamente para o topo de **Minha semana**, com a etiqueta **vence amanhã**, data exata atualizada e o link do material abrindo normalmente.
