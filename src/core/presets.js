// Built-in SQL DDL presets for quick testing and demonstrations

export const SQL_PRESETS = {
  clinic: `CREATE TABLE pacientes (
  id INTEGER PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  documento VARCHAR(20) UNIQUE NOT NULL,
  telefono VARCHAR(20)
);

CREATE TABLE especialistas (
  id INTEGER PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  especialidad VARCHAR(80) NOT NULL
);

CREATE TABLE citas (
  id INTEGER PRIMARY KEY,
  paciente_id INTEGER NOT NULL,
  especialista_id INTEGER NOT NULL,
  fecha DATETIME NOT NULL,
  estado VARCHAR(30) NOT NULL,
  FOREIGN KEY (paciente_id) REFERENCES pacientes(id),
  FOREIGN KEY (especialista_id) REFERENCES especialistas(id)
);`,

  ecommerce: `CREATE TABLE clientes (
  cliente_id INT PRIMARY KEY,
  correo NVARCHAR(150) UNIQUE NOT NULL,
  nombre NVARCHAR(100) NOT NULL
);

CREATE TABLE productos (
  producto_id INT PRIMARY KEY,
  sku NVARCHAR(40) UNIQUE NOT NULL,
  precio DECIMAL(10,2) NOT NULL,
  stock INT NOT NULL
);

CREATE TABLE pedidos (
  pedido_id INT PRIMARY KEY,
  cliente_id INT NOT NULL,
  fecha DATETIME NOT NULL,
  total DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (cliente_id) REFERENCES clientes(cliente_id)
);

CREATE TABLE detalle_pedidos (
  detalle_id INT PRIMARY KEY,
  pedido_id INT NOT NULL,
  producto_id INT NOT NULL,
  cantidad INT NOT NULL,
  FOREIGN KEY (pedido_id) REFERENCES pedidos(pedido_id),
  FOREIGN KEY (producto_id) REFERENCES productos(producto_id)
);`,

  broken: `CREATE TABLE usuarios (
  usuario_id INT PRIMARY KEY,
  correo VARCHAR(120) NOT NULL
);

CREATE TABLE auditoria (
  evento VARCHAR(100) NOT NULL,
  usuario_id VARCHAR(40) NOT NULL,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(usuario_id),
  FOREIGN KEY (rol_id) REFERENCES roles(id)
);`
};

export function getPresetSql(key) {
  return Object.prototype.hasOwnProperty.call(SQL_PRESETS, key) ? SQL_PRESETS[key] : "";
}
