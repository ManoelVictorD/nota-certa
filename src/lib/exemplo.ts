// XMLs sintéticos de exemplo — dados inventados, só para testar a
// interface sem ter um XML real à mão. Nenhum dado real de empresa.
// O exemplo válido é o fixture `fixtures/nfe-valida.xml`; o exemplo com
// erro é `exemplo-com-erro.xml` (neste diretório). Os dois são importados
// como texto (`?raw`) para que o namespace oficial da NF-e não precise ser
// repetido como string no código TypeScript — ele é um identificador de
// namespace do documento, nunca uma URL acessada (o app não faz nenhuma
// requisição).

import exemploComErro from "./exemplo-com-erro.xml?raw";
import exemploValido from "../../fixtures/nfe-valida.xml?raw";

export const EXEMPLO_VALIDO: string = exemploValido;
export const EXEMPLO_COM_ERRO: string = exemploComErro;
