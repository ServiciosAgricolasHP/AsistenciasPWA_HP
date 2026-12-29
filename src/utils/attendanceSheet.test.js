import { describe, it, expect } from 'vitest'
import {
  canEditSheet,
  clockOf,
  countsByLabor,
  countsOf,
  editableHeaderOf,
  entryLaborOf,
  entryOf,
  headerChangesOf,
  headerProblem,
  hoursOf,
  isMySheet,
  laborOfEntry,
  laborsOfSheet,
  localTime,
  millisOf,
  parseSheetId,
  placeName,
  shareName,
  shareTitleOf,
  sheetHeaderOf,
  sheetId,
  sheetsInOrder,
  sortedEntries,
  timeText,
  uploadGapText,
  workerIdsOf,
} from './attendanceSheet'

describe('el id de la planilla', () => {
  it('junta fecha, faena y uid con el separador del repo', () => {
    expect(sheetId('2026-12-10', 'f1', 'u1')).toBe('2026-12-10__f1__u1')
  })

  it('se vuelve a partir en las mismas tres piezas', () => {
    expect(parseSheetId('2026-12-10__f1__u1')).toEqual({
      date: '2026-12-10',
      faenaId: 'f1',
      supervisorUid: 'u1',
    })
  })

  it('rechaza un id que no tiene exactamente tres piezas, como la regla', () => {
    expect(parseSheetId('2026-12-10__f1')).toBe(null)
    expect(parseSheetId('2026-12-10__f1__u1__x')).toBe(null)
    expect(parseSheetId('2026-12-10____u1')).toBe(null)
    expect(parseSheetId('')).toBe(null)
    expect(parseSheetId(null)).toBe(null)
  })

  it('la planilla es mía solo si termina en mi uid', () => {
    expect(isMySheet('2026-12-10__f1__u1', 'u1')).toBe(true)
    expect(isMySheet('2026-12-10__f1__u2', 'u1')).toBe(false)
    expect(isMySheet('2026-12-10__f1__u1', '')).toBe(false)
    expect(isMySheet('cualquier cosa', 'u1')).toBe(false)
  })
})

describe('las horas', () => {
  it('acepta HH:MM y completa la hora de un dígito', () => {
    expect(timeText('07:30')).toBe('07:30')
    expect(timeText('7:30')).toBe('07:30')
    expect(timeText(' 23:59 ')).toBe('23:59')
  })

  it('rechaza lo que no es una hora del día', () => {
    expect(timeText('24:00')).toBe('')
    expect(timeText('07:60')).toBe('')
    expect(timeText('0730')).toBe('')
    expect(timeText('')).toBe('')
    expect(timeText(null)).toBe('')
  })

  it('localTime da la hora del teléfono con dos dígitos', () => {
    expect(localTime(new Date(2026, 11, 10, 7, 5))).toBe('07:05')
    expect(localTime('no es fecha')).toBe('')
  })
})

describe('el encabezado', () => {
  it('el nombre del conductor va como nombre de registro', () => {
    expect(sheetHeaderOf({ transportName: 'JUAN PEREZ' }).transportName).toBe('Juan Perez')
    expect(sheetHeaderOf({ transportName: 'juan perez' }).transportName).toBe('Juan Perez')
  })

  it('la labor del día no se normaliza: solo se corrige si viene gritada', () => {
    expect(sheetHeaderOf({ laborText: 'MAQUINAS DE FRAMBUESA' }).laborText).toBe('Maquinas de frambuesa')
    expect(sheetHeaderOf({ laborText: 'máquinas de Frambuesa' }).laborText).toBe('máquinas de Frambuesa')
    expect(sheetHeaderOf({ laborText: 'otros: máquinas' }).laborText).toBe('otros: máquinas')
  })

  it('deja vacío lo que no se llenó, sin undefined', () => {
    const header = sheetHeaderOf({})
    expect(header.cycleId).toBe('')
    expect(header.laborText).toBe('')
    expect(header.startTime).toBe('')
    expect(Object.values(header).every((v) => v !== undefined)).toBe(true)
  })

  it('sin faena no se puede empezar; el ciclo sí puede faltar', () => {
    expect(headerProblem({})).toBe('Elige la faena.')
    expect(headerProblem({ faenaId: 'f1' })).toBe(null)
    expect(headerProblem({ faenaId: 'f1', cycleId: '' })).toBe(null)
  })

  it('avisa si una hora escrita no es una hora', () => {
    expect(headerProblem({ faenaId: 'f1', startTime: '25:00' })).toContain('ingreso')
    expect(headerProblem({ faenaId: 'f1', endTime: 'tarde' })).toContain('salida')
  })
})

describe('las horas extra', () => {
  it('acepta la coma de los decimales y el punto', () => {
    expect(hoursOf('1,5')).toBe(1.5)
    expect(hoursOf('1.5')).toBe(1.5)
    expect(hoursOf('2')).toBe(2)
    expect(hoursOf(3)).toBe(3)
  })

  it('sin horas extra no guarda un número', () => {
    expect(hoursOf('')).toBe(null)
    expect(hoursOf(null)).toBe(null)
    expect(hoursOf(undefined)).toBe(null)
    expect(hoursOf('0')).toBe(null)
    expect(hoursOf('-2')).toBe(null)
    expect(hoursOf('muchas')).toBe(null)
  })
})

describe('corregir el encabezado', () => {
  it('no deja cambiar la faena, que es parte del id', () => {
    const header = editableHeaderOf({ faenaId: 'f2', faenaName: 'Otra', laborText: 'Poda' })
    expect(header.faenaId).toBe(undefined)
    expect(header.faenaName).toBe(undefined)
    expect(header.laborText).toBe('Poda')
  })

  it('corrige las mayúsculas igual que al abrir la planilla', () => {
    expect(editableHeaderOf({ transportName: 'JUAN PEREZ' }).transportName).toBe('Juan Perez')
    expect(editableHeaderOf({ laborText: 'MAQUINAS DE FRAMBUESA' }).laborText).toBe('Maquinas de frambuesa')
    expect(editableHeaderOf({ overtimeHours: '1,5' }).overtimeHours).toBe(1.5)
  })

  it('anota solo los campos que cambiaron, con el valor anterior y el nuevo', () => {
    const before = editableHeaderOf({ laborText: 'Poda', groupLeader: 'CHILENOS', startTime: '08:00' })
    const after = editableHeaderOf({ laborText: 'Amarre', groupLeader: 'CHILENOS', startTime: '08:00' })
    expect(headerChangesOf(before, after)).toEqual({ laborText: { from: 'Poda', to: 'Amarre' } })
  })

  it('un encabezado igual no tiene nada que guardar', () => {
    const header = editableHeaderOf({ laborText: 'Poda', endTime: '17:30' })
    expect(headerChangesOf(header, header)).toEqual({})
  })

  it('un campo que la planilla no tenía cuenta como vacío', () => {
    expect(headerChangesOf({}, { notes: 'Llovió' })).toEqual({ notes: { from: '', to: 'Llovió' } })
    expect(headerChangesOf({ overtimeHours: null }, { overtimeHours: 2 })).toEqual({
      overtimeHours: { from: '', to: 2 },
    })
  })
})

describe('una asistencia', () => {
  it('guarda el RUT normalizado y de qué tipo es', () => {
    const entry = entryOf({ workerId: 'w1', rut: '12.345.678-5', name: 'Ana', idMethod: 'idCard' })
    expect(entry.rut).toBe('12345678-5')
    expect(entry.idType).toBe('rut')
    expect(entry.idMethod).toBe('idCard')
    expect(entry.state).toBe('present')
  })

  it('el identificador de extranjero queda como foreign', () => {
    expect(entryOf({ workerId: 'w2', rut: '12345678-h' }).idType).toBe('foreign')
  })

  it('un método o un estado que no existe cae en el por defecto', () => {
    const entry = entryOf({ workerId: 'w1', idMethod: 'inventado', state: 'inventado' })
    expect(entry.idMethod).toBe('manual')
    expect(entry.state).toBe('present')
  })

  it('no escribe campos vacíos que la regla no espera', () => {
    const entry = entryOf({ workerId: 'w1', rut: '12345678-5' })
    expect('qrCode' in entry).toBe(false)
    expect('workerRequestId' in entry).toBe(false)
  })
})

describe('el resumen de la planilla', () => {
  const entries = [
    { workerId: 'a', state: 'present' },
    { workerId: 'b', state: 'late' },
    { workerId: 'c', state: 'present' },
    { workerId: 'd', state: 'absent' },
  ]

  it('cuenta por estado', () => {
    expect(countsOf(entries)).toEqual({ present: 2, late: 1, earlyLeave: 0, absent: 1 })
  })

  it('una anulada no cuenta ni aparece en workerIds', () => {
    const conAnulada = [...entries, { workerId: 'e', state: 'present', voidedAt: 'ayer' }]
    expect(countsOf(conAnulada).present).toBe(2)
    expect(workerIdsOf(conAnulada)).toEqual(['a', 'b', 'c', 'd'])
  })

  it('sin asistencias, todo en cero', () => {
    expect(countsOf([])).toEqual({ present: 0, late: 0, earlyLeave: 0, absent: 0 })
    expect(workerIdsOf(null)).toEqual([])
  })
})

describe('clockOf', () => {
  it('es la hora del teléfono de un Timestamp', () => {
    const at = new Date(2026, 11, 10, 8, 7)
    expect(clockOf({ toMillis: () => at.getTime() })).toBe('08:07')
  })

  it('una copia que pasó por el almacenamiento trae segundos', () => {
    const at = new Date(2026, 11, 10, 17, 45)
    expect(clockOf({ seconds: Math.floor(at.getTime() / 1000) })).toBe('17:45')
  })

  it('sin hora no inventa una', () => {
    expect(clockOf(null)).toBe('')
  })
})

describe('sortedEntries', () => {
  it('ordena por nombre, como se muestran y como salen en la imagen', () => {
    const list = [{ name: 'Zoe' }, { name: 'ana' }, { name: 'Ñire' }, { name: 'Bruno' }]
    expect(sortedEntries(list).map((e) => e.name)).toEqual(['ana', 'Bruno', 'Ñire', 'Zoe'])
  })

  it('no toca la lista que recibe', () => {
    const list = [{ name: 'Zoe' }, { name: 'Ana' }]
    sortedEntries(list)
    expect(list[0].name).toBe('Zoe')
  })
})

describe('uploadGapText', () => {
  const at = (date) => ({ toMillis: () => date.getTime() })

  it('una asistencia que subió al tiro no dice nada', () => {
    const device = new Date(2026, 11, 10, 8, 30)
    const server = new Date(2026, 11, 10, 8, 30, 3)
    expect(uploadGapText({ deviceAt: at(device), serverAt: at(server) })).toBe('')
  })

  it('una que se tomó sin señal dice a qué hora subió', () => {
    const device = new Date(2026, 11, 10, 8, 30)
    const server = new Date(2026, 11, 10, 14, 12)
    expect(uploadGapText({ deviceAt: at(device), serverAt: at(server) })).toBe(
      'Registrada sin señal, subió a las 14:12',
    )
  })

  it('mientras está encolada todavía no hay nada que contar', () => {
    expect(uploadGapText({ deviceAt: at(new Date()), serverAt: null })).toBe('')
  })
})

describe('millisOf', () => {
  it('lee un Timestamp del SDK y una copia guardada', () => {
    expect(millisOf({ toMillis: () => 1000 })).toBe(1000)
    expect(millisOf({ seconds: 2 })).toBe(2000)
    expect(millisOf(undefined)).toBe(0)
  })
})

describe('la labor de cada persona', () => {
  const sheet = { laborText: 'Poda' }
  const entries = [
    { workerId: 'w1', state: 'present' },
    { workerId: 'w2', state: 'present', laborText: 'Amarre' },
    { workerId: 'w3', state: 'late', laborText: 'Amarre' },
    { workerId: 'w4', state: 'present', laborText: 'Riego' },
    { workerId: 'w5', state: 'present', laborText: 'Cosecha', voidedAt: 1 },
  ]

  it('sin labor propia es la del encabezado', () => {
    expect(laborOfEntry({ workerId: 'w1' }, sheet)).toBe('Poda')
    expect(laborOfEntry({ workerId: 'w2', laborText: 'Amarre' }, sheet)).toBe('Amarre')
    expect(laborOfEntry({}, {})).toBe('')
  })

  it('asignar la del encabezado es no guardarle ninguna', () => {
    expect(entryLaborOf('Poda', sheet)).toBe('')
    expect(entryLaborOf('  Amarre  ', sheet)).toBe('Amarre')
    expect(entryLaborOf('', sheet)).toBe('')
  })

  it('la labor asignada se corrige solo si viene gritada', () => {
    expect(entryLaborOf('AMARRE DE PARRONES', sheet)).toBe('Amarre de parrones')
    expect(entryLaborOf('amarre de Parrones', sheet)).toBe('amarre de Parrones')
  })

  it('las labores de la planilla van con la del encabezado primero', () => {
    expect(laborsOfSheet(entries, sheet)).toEqual(['Poda', 'Amarre', 'Riego'])
  })

  it('no cuenta las anuladas ni repite una labor', () => {
    expect(laborsOfSheet(entries, sheet)).not.toContain('Cosecha')
  })

  it('con la del encabezado sin nadie, no aparece', () => {
    const moved = [{ workerId: 'w1', laborText: 'Amarre' }]
    expect(laborsOfSheet(moved, sheet)).toEqual(['Amarre'])
  })

  it('una planilla sin asistencias todavía no tiene labores', () => {
    expect(laborsOfSheet([], sheet)).toEqual([])
    expect(laborsOfSheet(null, sheet)).toEqual([])
  })

  it('cuenta cuánta gente hay en cada labor, en el mismo orden', () => {
    expect(countsByLabor(entries, sheet)).toEqual([
      { labor: 'Poda', count: 1 },
      { labor: 'Amarre', count: 2 },
      { labor: 'Riego', count: 1 },
    ])
  })
})

describe('el orden de las planillas del día', () => {
  const sheets = [
    { id: 's3', faenaName: 'Santa Rosa', supervisorName: 'Ana' },
    { id: 's1', faenaName: 'El Peumo', supervisorName: 'Luis' },
    { id: 's2', faenaName: 'El Peumo', supervisorName: 'Ana' },
  ]

  it('ordena por faena y, dentro de la faena, por supervisor', () => {
    expect(sheetsInOrder(sheets).map((s) => s.id)).toEqual(['s2', 's1', 's3'])
  })

  it('una planilla sin nombre de faena se ordena por su id de faena', () => {
    const sinNombre = [{ id: 'a', faenaId: 'zeta' }, { id: 'b', faenaId: 'alfa' }]
    expect(sheetsInOrder(sinNombre).map((s) => s.id)).toEqual(['b', 'a'])
  })

  it('no toca la lista que recibe, y sin lista devuelve una vacía', () => {
    const original = [...sheets]
    sheetsInOrder(sheets)
    expect(sheets).toEqual(original)
    expect(sheetsInOrder(null)).toEqual([])
  })
})

describe('quién puede escribir en una planilla', () => {
  const id = '2026-12-28__f1__u1'

  it('su supervisor, mientras está abierta', () => {
    expect(canEditSheet({ id, uid: 'u1', role: 'harvest', status: 'open' })).toBe(true)
    expect(canEditSheet({ id, uid: 'u1', role: 'harvest', status: 'closed' })).toBe(false)
  })

  it('no la de otro supervisor', () => {
    expect(canEditSheet({ id, uid: 'u2', role: 'harvest', status: 'open' })).toBe(false)
  })

  it('un admin, cualquiera y también cerrada', () => {
    expect(canEditSheet({ id, uid: 'u2', role: 'admin', status: 'closed' })).toBe(true)
    expect(canEditSheet({ id, uid: 'u2', role: 'Admin', status: 'open' })).toBe(true)
  })

  it('sin cuenta, nadie', () => {
    expect(canEditSheet({ id, uid: '', role: '', status: 'open' })).toBe(false)
  })
})

describe('el lugar y el texto al compartir', () => {
  const sheet = { faenaName: 'Fundo Los Robles', subfaenaName: 'Cuartel 3', date: '2026-12-28' }

  it('nombra la faena y la subfaena', () => {
    expect(placeName(sheet)).toBe('Fundo Los Robles · Cuartel 3')
  })

  it('sin subfaena deja solo la faena, sin separador suelto', () => {
    expect(placeName({ faenaName: 'Fundo Los Robles' })).toBe('Fundo Los Robles')
    expect(placeName({})).toBe('')
  })

  it('se comparte con el nombre de la subfaena', () => {
    expect(shareName(sheet)).toBe('Cuartel 3')
  })

  it('sin subfaena se comparte con el de la faena', () => {
    expect(shareName({ faenaName: 'Fundo Los Robles' })).toBe('Fundo Los Robles')
    expect(shareName({})).toBe('')
  })

  it('el texto al compartir dice qué es, dónde es y qué día', () => {
    expect(shareTitleOf(sheet)).toBe('Planilla de asistencia · Cuartel 3 · lunes 28 de diciembre')
  })

  it('una planilla sin lugar ni fecha no deja separadores sueltos', () => {
    expect(shareTitleOf({})).toBe('Planilla de asistencia')
  })
})
