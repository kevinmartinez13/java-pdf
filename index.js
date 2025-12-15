require('dotenv').config();
const express = require('express');
const nodemailer = require('nodemailer');
const { PDFDocument, StandardFonts } = require('pdf-lib');
const { encryptPDF } = require('@pdfsmaller/pdf-encrypt-lite');

const app = express();
app.use(express.json());

// Transporter de nodemailer
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Usuarios de ejemplo
const usuarios = [
  { id: 1, nombre: 'Juan', email: 'juan@gmail.com' },
  { id: 2, nombre: 'Maria', email: 'maria@gmail.com' }
];

app.get('/', (req, res) => {
  res.send("Servidor activo y listo");
});

app.post('/api/enviar-reporte', async (req, res) => {
  try {
    const { usuarioId } = req.body;
    const usuario = usuarios.find(u => u.id === usuarioId);
    if (!usuario) return res.status(404).json({ error: "Usuario no encontrado" });

    // 1) Generar PDF con pdf-lib
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([600, 400]);
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

    page.drawText(`Hola ${usuario.nombre},`, { x: 50, y: 350, size: 20, font });
    page.drawText("Este es tu reporte mensual.", { x: 50, y: 320, size: 14, font });

    const pdfBytes = await pdfDoc.save();

    // 2) Encriptar el PDF con contraseña
    const password = "1234"; // Contraseña que quieres que pida
    const pdfProtegido = await encryptPDF(pdfBytes, password);

    // 3) Enviar correo con PDF protegido
    await transporter.sendMail({
      from: `"Mi App" <${process.env.EMAIL_USER}>`,
      to: usuario.email,
      subject: "Tu reporte mensual",
      text: "Adjunto está tu reporte protegido con contraseña 1234",
      attachments: [
        {
          filename: "reporte.pdf",
          content: pdfProtegido
        }
      ]
    });

    res.json({ exito: true, mensaje: "Reporte enviado por email con contraseña" });

  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor corriendo en http://localhost:${PORT}`));
