// ==========================================
// IDENTIFICAÇÃO DO GRUPO
// ==========================================

// Informe o número do grupo:
const grupo = "INDIVIDUAL";

// Informe os nomes completos dos integrantes:
const integrantes = ["WEBER FERNANDES DA SILVA"];

console.log(`Executando testes do ${grupo}`);
console.log(`Integrantes: ${integrantes.join(", ")}`);

// ==========================================
// TESTES AUTOMATIZADOS
// ==========================================

const { faker } = require("@faker-js/faker");
const { solicitarCartao } = require("../src/solicitaCartao");
const { consultarInadimplencia } = require("../src/consultaCliente");

jest.mock("../src/consultaCliente");

describe("solicitarCartao", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("A. Validação da idade", () => {
    test("deve lançar exceção quando a idade for inferior a 18 anos", () => {
      const nome = faker.person.fullName();
      const idade = faker.number.int({ min: 1, max: 17 });
      const cpf = faker.string.numeric(11);
      const renda = faker.number.int({ min: 1500, max: 4999 });

      expect(() => solicitarCartao(nome, idade, cpf, renda)).toThrow(
        "Idade inválida"
      );
    });

    test("deve lançar exceção quando a idade não for um número inteiro", () => {
      const nome = faker.person.fullName();
      const idade = faker.number.int({ min: 18, max: 60 }) + 0.5;
      const cpf = faker.string.numeric(11);
      const renda = faker.number.int({ min: 1500, max: 4999 });

      expect(() => solicitarCartao(nome, idade, cpf, renda)).toThrow(
        "Idade inválida"
      );
    });

    test("não deve executar a consulta de inadimplência quando a idade for inválida", () => {
      const nome = faker.person.fullName();
      const idade = faker.number.int({ min: 1, max: 17 });
      const cpf = faker.string.numeric(11);
      const renda = faker.number.int({ min: 1500, max: 4999 });

      expect(() => solicitarCartao(nome, idade, cpf, renda)).toThrow(
        "Idade inválida"
      );

      expect(consultarInadimplencia).not.toHaveBeenCalled();
    });

    test("deve prosseguir para a análise quando a idade for igual a 18 anos", () => {
      consultarInadimplencia.mockReturnValue(false);

      const nome = faker.person.fullName();
      const cpf = faker.string.numeric(11);
      const renda = faker.number.int({ min: 1500, max: 4999 });

      const resultado = solicitarCartao(nome, 18, cpf, renda);

      expect(consultarInadimplencia).toHaveBeenCalledTimes(1);
      expect(resultado.modalidade).toBe("Padrão");
    });
  });

  describe("B. Consulta de inadimplência", () => {
    test("deve negar a solicitação quando o cliente estiver inadimplente", () => {
      consultarInadimplencia.mockReturnValue(true);

      const nome = faker.person.fullName();
      const idade = faker.number.int({ min: 18, max: 70 });
      const cpf = faker.string.numeric(11);
      const renda = faker.number.int({ min: 1500, max: 4999 });

      const resultado = solicitarCartao(nome, idade, cpf, renda);

      expect(resultado).toEqual({
        nome: nome.trim(),
        modalidade: "Não aprovado",
        limite: 0,
        motivo: "Cliente possui inadimplência"
      });
    });

    test("deve encaminhar o CPF informado corretamente para a função de consulta", () => {
      consultarInadimplencia.mockReturnValue(false);

      const nome = faker.person.fullName();
      const idade = faker.number.int({ min: 18, max: 70 });
      const cpf = faker.string.numeric(11);
      const renda = faker.number.int({ min: 1500, max: 4999 });

      solicitarCartao(nome, idade, cpf, renda);

      expect(consultarInadimplencia).toHaveBeenCalledWith(cpf);
    });

    test("deve impedir a aprovação por inadimplência mesmo com renda para cartão Premium", () => {
      consultarInadimplencia.mockReturnValue(true);

      const nome = faker.person.fullName();
      const idade = faker.number.int({ min: 18, max: 70 });
      const cpf = faker.string.numeric(11);
      const renda = faker.number.int({ min: 5000, max: 20000 });

      const resultado = solicitarCartao(nome, idade, cpf, renda);

      expect(resultado).toEqual({
        nome: nome.trim(),
        modalidade: "Não aprovado",
        limite: 0,
        motivo: "Cliente possui inadimplência"
      });
    });
  });

  describe("C. Análise da renda", () => {
    beforeEach(() => {
      consultarInadimplencia.mockReturnValue(false);
    });

    test("deve reprovar cliente adimplente com renda inferior a R$ 1.500", () => {
      const nome = faker.person.fullName();
      const idade = faker.number.int({ min: 18, max: 70 });
      const cpf = faker.string.numeric(11);
      const renda = faker.number.int({ min: 0, max: 1499 });

      const resultado = solicitarCartao(nome, idade, cpf, renda);

      expect(resultado).toEqual({
        nome: nome.trim(),
        modalidade: "Não aprovado",
        limite: 0,
        motivo: "Renda insuficiente"
      });
    });

    test("deve aprovar modalidade Padrão com renda exatamente igual a R$ 1.500", () => {
      const nome = faker.person.fullName();
      const idade = faker.number.int({ min: 18, max: 70 });
      const cpf = faker.string.numeric(11);

      const resultado = solicitarCartao(nome, idade, cpf, 1500);

      expect(resultado).toEqual({
        nome: nome.trim(),
        modalidade: "Padrão",
        limite: 1500,
        motivo: "Solicitação aprovada"
      });
    });

    test("deve aprovar modalidade Padrão com renda de R$ 4.999,99", () => {
      const nome = faker.person.fullName();
      const idade = faker.number.int({ min: 18, max: 70 });
      const cpf = faker.string.numeric(11);

      const resultado = solicitarCartao(nome, idade, cpf, 4999.99);

      expect(resultado).toEqual({
        nome: nome.trim(),
        modalidade: "Padrão",
        limite: 1500,
        motivo: "Solicitação aprovada"
      });
    });

    test("deve aprovar modalidade Premium com renda exatamente igual a R$ 5.000", () => {
      const nome = faker.person.fullName();
      const idade = faker.number.int({ min: 18, max: 70 });
      const cpf = faker.string.numeric(11);

      const resultado = solicitarCartao(nome, idade, cpf, 5000);

      expect(resultado).toEqual({
        nome: nome.trim(),
        modalidade: "Premium",
        limite: 10000,
        motivo: "Solicitação aprovada"
      });
    });

    test("deve aprovar modalidade Premium com renda superior a R$ 5.000", () => {
      const nome = faker.person.fullName();
      const idade = faker.number.int({ min: 18, max: 70 });
      const cpf = faker.string.numeric(11);
      const renda = faker.number.int({ min: 5001, max: 25000 });

      const resultado = solicitarCartao(nome, idade, cpf, renda);

      expect(resultado).toEqual({
        nome: nome.trim(),
        modalidade: "Premium",
        limite: 10000,
        motivo: "Solicitação aprovada"
      });
    });
  });

  describe("D. Retorno da função", () => {
    beforeEach(() => {
      consultarInadimplencia.mockReturnValue(false);
    });

    test("deve retornar objeto contendo os campos nome, modalidade, limite e motivo", () => {
      const nome = faker.person.fullName();
      const idade = faker.number.int({ min: 18, max: 70 });
      const cpf = faker.string.numeric(11);
      const renda = faker.number.int({ min: 1500, max: 4999 });

      const resultado = solicitarCartao(nome, idade, cpf, renda);

      expect(resultado).toHaveProperty("nome");
      expect(resultado).toHaveProperty("modalidade");
      expect(resultado).toHaveProperty("limite");
      expect(resultado).toHaveProperty("motivo");
    });

    test("deve remover espaços em branco no início e no final do nome", () => {
      const nomeBase = faker.person.fullName();
      const idade = faker.number.int({ min: 18, max: 70 });
      const cpf = faker.string.numeric(11);
      const renda = faker.number.int({ min: 1500, max: 4999 });

      const resultado = solicitarCartao(`   ${nomeBase}   `, idade, cpf, renda);

      expect(resultado.nome).toBe(nomeBase.trim());
    });
  });
});
