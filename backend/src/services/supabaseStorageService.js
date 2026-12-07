// Importa a função `createClient` da biblioteca do Supabase para iniciar a conexão com o projeto.
const { createClient } = require("@supabase/supabase-js");

// Cria o cliente do Supabase usando a URL do projeto e a chave de serviço (`SERVICE_ROLE_KEY`) das variáveis de ambiente.
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Define o nome do bucket (pasta/recipiente) no Supabase Storage onde as fotos dos equipamentos serão salvas.
const BUCKET_NAME = "equipments";

// Função assíncrona que envia um arquivo de imagem para o Supabase Storage e retorna a URL pública dele.
async function uploadEquipmentImage(file) {
    // Se nenhum arquivo foi enviado ou se o arquivo estiver vazio (tamanho 0), retorna `null` sem fazer upload.
    if (!file || file.size === 0) {
        return null;
    }

    // Monta um nome único para o arquivo combinando prefixo, timestamp atual (`Date.now()`) e o nome original.
    const fileName = `equipment-${Date.now()}-${file.originalname}`;
    // Envia o buffer do arquivo para o bucket configurado no Supabase Storage e captura possível erro.
    const { error } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(fileName, file.buffer, {
            // Informa o tipo MIME do arquivo (ex.: `image/png`, `image/jpeg`) e impede sobrescrever arquivos (`upsert: false`).
            contentType: file.mimetype,
            upsert: false
        });

    // Se o Supabase retornar erro no upload, lança uma exceção detalhando o problema.
    if (error) {
        throw new Error(`Falha ao enviar imagem para o Storage: ${error.message}`);
    }

    // Solicita ao Supabase Storage os dados públicos referentes ao arquivo que acabou de ser salvo.
    const { data } = supabase.storage
        .from(BUCKET_NAME)
        .getPublicUrl(fileName);

    // Retorna a URL pública gerada para que possa ser salva no banco de dados.
    return data.publicUrl;
}

// Exporta a função `uploadEquipmentImage` para ser utilizada em outras camadas da aplicação (como o service).
module.exports = { uploadEquipmentImage };