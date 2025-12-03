const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
} = require("@aws-sdk/lib-dynamodb");

const express = require("express");
const serverless = require("serverless-http");

const app = express();

const USERS_TABLE = process.env.USERS_TABLE;
const client = new DynamoDBClient();
const docClient = DynamoDBDocumentClient.from(client);

app.use(express.json());

// --- ENDPOINT: REGISTRO ---
app.post("/registro", async (req, res) => {
  const { nombre, apellido, correo, password } = req.body;

  if (!nombre || !apellido || !correo || !password) {
    return res.status(400).json({
      error:
        "Faltan datos: nombre, apellido, correo y password son obligatorios",
    });
  }

  const paramsGet = {
    TableName: USERS_TABLE,
    Key: { correo: correo },
  };

  try {
    const { Item } = await docClient.send(new GetCommand(paramsGet));
    if (Item) {
      return res.status(409).json({ error: "El correo ya está registrado" });
    }

    const nuevoUsuario = {
      correo: correo,
      nombre: nombre,
      apellido: apellido,
      password: password,
      createdAt: new Date().toISOString(),
    };

    const paramsPut = {
      TableName: USERS_TABLE,
      Item: nuevoUsuario,
    };

    await docClient.send(new PutCommand(paramsPut));

    res.status(201).json({
      message: "Usuario creado exitosamente",
      usuario: { nombre, apellido, correo },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "No se pudo registrar el usuario" });
  }
});

app.post("/login", async (req, res) => {
  const { correo, password } = req.body;

  if (!correo || !password) {
    return res
      .status(400)
      .json({ error: "Correo y password son obligatorios" });
  }

  const params = {
    TableName: USERS_TABLE,
    Key: { correo: correo },
  };

  try {
    const command = new GetCommand(params);
    const { Item } = await docClient.send(command);

    if (!Item) {
      return res.status(401).json({ error: "Credenciales inválidas" });
    }

    if (Item.password !== password) {
      return res.status(401).json({ error: "Credenciales inválidas" });
    }

    res.json({
      message: "Login exitoso",
      userId: Item.correo,
      nombre: Item.nombre,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Error interno en el login" });
  }
});

app.use((req, res, next) => {
  return res.status(404).json({
    error: "Not Found",
  });
});

exports.handler = serverless(app);
