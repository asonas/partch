#include "partch_xiao.h"

#ifndef EXPECTED_UART_BAUDRATE
#error "EXPECTED_UART_BAUDRATE must be defined"
#endif

_Static_assert(PARTCH_XIAO_UART_BAUDRATE == EXPECTED_UART_BAUDRATE,
               "unexpected XIAO UART baudrate");

int
main(void)
{
  return 0;
}
