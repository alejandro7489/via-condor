export const winForm=String.raw`
$ErrorActionPreference = 'Stop'
if (-not [Console]::IsOutputRedirected) { exit 3 }
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()
$ui = New-Object System.Windows.Forms.Form
$ui.Text = 'Vía Cóndor  |  Presage'
$ui.StartPosition = 'CenterScreen'
$ui.TopMost = $true
$ui.FormBorderStyle = 'FixedDialog'
$ui.MaximizeBox = $false
$ui.MinimizeBox = $false
$ui.ClientSize = New-Object Drawing.Size(528,291)
$ui.BackColor = [Drawing.ColorTranslator]::FromHtml('#FFF4D8')
$ui.ForeColor = [Drawing.ColorTranslator]::FromHtml('#103935')
$ui.Font = New-Object Drawing.Font('Segoe UI',10)
$ui.AutoScaleMode = 'Dpi'
function New-ViaLabel([string]$word,[int]$y,[int]$h) {
  $label = New-Object Windows.Forms.Label
  $label.SetBounds(24,$y,485,$h)
  $label.Text=$word
  $ui.Controls.Add($label)
  return $label
}
$heading=New-ViaLabel 'Vía Cóndor' 16 38
$heading.Font = New-Object Drawing.Font('Georgia',19,[Drawing.FontStyle]::Bold)
$explain=New-ViaLabel 'Clave de Presage  /  Solo para esta sesión local' 65 24
$box=New-Object Windows.Forms.TextBox
$box.SetBounds(26,98,359,34)
$box.Font = New-Object Drawing.Font('Segoe UI',13)
$box.ShortcutsEnabled=$true
$box.UseSystemPasswordChar=$true
$box.MaxLength=4096
$ui.Controls.Add($box)
$paste=New-Object Windows.Forms.Button
$paste.SetBounds(392,96,109,35)
$paste.Text='Pegar'
$ui.Controls.Add($paste)
$feedback=New-ViaLabel 'Pulsa Pegar o Ctrl+V. Verás puntos al recibir la clave.' 140 29
$detail=New-ViaLabel 'La cámara seguirá apagada. La clave no se guarda en archivos ni se escribe en la consola.' 173 49
$cancel=New-Object Windows.Forms.Button
$cancel.SetBounds(197,230,125,40)
$cancel.Text='Cancelar'
$cancel.DialogResult='Cancel'
$ui.CancelButton=$cancel
$ui.Controls.Add($cancel)
$ok=New-Object Windows.Forms.Button
$ok.SetBounds(330,230,171,40)
$ok.Text='Continuar'
$ok.BackColor=$ui.ForeColor
$ok.ForeColor=$ui.BackColor
$ok.FlatStyle='Flat'
$ok.Enabled=$false
$ok.DialogResult='OK'
$ui.AcceptButton=$ok
$ui.Controls.Add($ok)
$box.Add_TextChanged({
  $len=$box.Text.Trim().Length
  $feedback.Text=($len.ToString()+' caracteres  ·  La clave permanece oculta')
  $ok.Enabled=($len -gt 0)
})
$paste.Add_Click({ $box.SelectAll(); $box.Paste(); [void]$box.Focus() })
$ui.Add_Shown({$ui.BringToFront(); $ui.Activate(); [void]$box.Focus()})
$result=$ui.ShowDialog()
if($result -eq [Windows.Forms.DialogResult]::OK) {
  [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
  [Console]::Out.Write($box.Text.Trim())
}
$box.Clear()
$ui.Dispose()
`
